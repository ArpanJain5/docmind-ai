package com.docmind.backend.service;

import com.docmind.backend.ai.AiException;
import com.docmind.backend.ai.AiMessage;
import com.docmind.backend.ai.AiService;
import com.docmind.backend.dto.SummaryProgress;
import com.docmind.backend.dto.SummaryResponse;
import com.docmind.backend.model.Document;
import com.docmind.backend.model.DocumentStatus;
import com.docmind.backend.model.Role;
import com.docmind.backend.repository.DocumentRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.http.HttpStatusCode;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

import java.time.Instant;
import java.util.ArrayList;
import java.util.List;
import java.util.Set;
import java.util.concurrent.ConcurrentHashMap;
import java.util.function.Consumer;

// Summarizes a whole document, even a long one that does not fit into one AI request ("map-reduce"):
//   1. MAP      cut the document into parts and summarize every part
//   2. REDUCE   combine the partial summaries (in steps, if there are many)
//   3. WRITE    write the final summary from what is left, and stream it
// The AI service limits tokens per minute, so every call first asks the TokenBudget for room.
@Service
public class SummaryService {

    // A request that combines summaries holds at most this many characters
    private static final int COMBINE_CHARS = 12_000;
    // What we expect the AI to write back, used for the token estimate
    private static final int PART_OUTPUT_TOKENS = 400;
    private static final int FINAL_OUTPUT_TOKENS = 700;

    // The work to do for one summary. It is made by prepare() and finished with finish().
    public record Job(Long userId, Long documentId, List<String> parts) {
    }

    private final DocumentRepository documentRepository;
    private final AiService aiService;
    private final int partChars;
    private final int maxParts;
    private final TokenBudget budget;

    // Documents with a summary being written right now (one summary per document at a time)
    private final Set<Long> running = ConcurrentHashMap.newKeySet();

    @Autowired
    public SummaryService(DocumentRepository documentRepository,
                          AiService aiService,
                          @Value("${app.summary.part-chars:6000}") int partChars,
                          @Value("${app.summary.max-parts:60}") int maxParts,
                          @Value("${app.ai.tokens-per-minute:0}") int tokensPerMinute) {
        this(documentRepository, aiService, partChars, maxParts,
                new TokenBudget(tokensPerMinute, System::currentTimeMillis, Thread::sleep));
    }

    // For tests: with a budget that uses a fake clock
    SummaryService(DocumentRepository documentRepository, AiService aiService,
                   int partChars, int maxParts, TokenBudget budget) {
        this.documentRepository = documentRepository;
        this.aiService = aiService;
        this.partChars = partChars;
        this.maxParts = maxParts;
        this.budget = budget;
    }

    // Everything that can be refused is refused HERE, before any streaming starts,
    // so the screen gets a real 404, 400, 422 or 409.
    public Job prepare(Long userId, Long documentId) {
        Document document = documentRepository.findByIdAndUserId(documentId, userId) // 404 unless it is YOURS
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Document not found"));
        if (document.getStatus() != DocumentStatus.READY) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "This document has no readable text");
        }

        String text = documentRepository.findTextByIdAndUserId(documentId, userId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Document not found"));
        List<String> parts = SummaryPlanner.parts(text, partChars);
        if (parts.isEmpty()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "This document has no readable text");
        }
        if (parts.size() > maxParts) {
            throw new ResponseStatusException(HttpStatusCode.valueOf(422), "This document is too long to summarize");
        }

        if (!running.add(documentId)) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "A summary of this document is already being written");
        }
        return new Job(userId, documentId, parts);
    }

    // Always call this when the work is over, also after a failure
    public void finish(Job job) {
        running.remove(job.documentId());
    }

    // Writes the summary. onProgress says where we are, onToken gets the final text piece by piece.
    public String run(Job job, Consumer<SummaryProgress> onProgress, Consumer<String> onToken) {
        List<String> parts = job.parts();
        String summary;

        if (parts.size() == 1) {
            // Short enough for one request: no steps in between
            summary = writeFinal(parts.get(0), false, onProgress, onToken);
        } else {
            List<String> partials = new ArrayList<>();
            for (int i = 0; i < parts.size(); i++) {
                onProgress.accept(new SummaryProgress("PARTS", i, parts.size()));
                partials.add(ask(SummaryPrompts.forPart(parts.get(i), i + 1, parts.size()),
                        SummaryPrompts.PART_REQUEST));
            }
            onProgress.accept(new SummaryProgress("PARTS", parts.size(), parts.size()));

            partials = combine(partials, onProgress);
            summary = writeFinal(SummaryPlanner.join(partials), true, onProgress, onToken);
        }

        // Saved for the owner, so nobody has to pay for the same summary twice
        documentRepository.saveSummary(job.documentId(), job.userId(), summary, Instant.now());
        return summary;
    }

    public SummaryResponse getSummary(Long userId, Long documentId) {
        Document document = documentRepository.findByIdAndUserId(documentId, userId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Document not found"));
        if (document.getSummary() == null) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "No summary yet");
        }
        return new SummaryResponse(document.getSummary(), document.getSummarizedAt());
    }

    // ---------- the steps ----------

    // While the partial summaries are too many for one request, combine them in groups
    private List<String> combine(List<String> partials, Consumer<SummaryProgress> onProgress) {
        while (SummaryPlanner.join(partials).length() > COMBINE_CHARS) {
            List<List<String>> groups = SummaryPlanner.group(partials, COMBINE_CHARS);
            if (groups.size() >= partials.size()) {
                break; // nothing would get smaller, so stop instead of looping for ever
            }
            List<String> next = new ArrayList<>();
            for (int i = 0; i < groups.size(); i++) {
                onProgress.accept(new SummaryProgress("COMBINING", i, groups.size()));
                next.add(ask(SummaryPrompts.forCombining(SummaryPlanner.join(groups.get(i))),
                        SummaryPrompts.COMBINE_REQUEST));
            }
            onProgress.accept(new SummaryProgress("COMBINING", groups.size(), groups.size()));
            partials = next;
        }
        return partials;
    }

    // One AI call whose whole answer we wait for
    private String ask(String systemPrompt, String request) {
        waitForBudget(systemPrompt, request, PART_OUTPUT_TOKENS);
        try {
            return aiService.complete(systemPrompt, List.of(new AiMessage(Role.USER, request))).strip();
        } catch (AiException e) {
            throw new ResponseStatusException(HttpStatus.BAD_GATEWAY, "The AI service is unavailable", e);
        }
    }

    // The last AI call: its answer is streamed to the screen
    private String writeFinal(String material, boolean fromSummaries,
                              Consumer<SummaryProgress> onProgress, Consumer<String> onToken) {
        onProgress.accept(new SummaryProgress("WRITING", 0, 0));
        String systemPrompt = SummaryPrompts.forFinal(material, fromSummaries);
        waitForBudget(systemPrompt, SummaryPrompts.FINAL_REQUEST, FINAL_OUTPUT_TOKENS);
        try {
            return aiService.stream(systemPrompt,
                    List.of(new AiMessage(Role.USER, SummaryPrompts.FINAL_REQUEST)), onToken).strip();
        } catch (AiException e) {
            throw new ResponseStatusException(HttpStatus.BAD_GATEWAY, "The AI service is unavailable", e);
        }
    }

    // About 4 characters make 1 token. We also count what we expect the AI to write back.
    private void waitForBudget(String systemPrompt, String request, int outputTokens) {
        int tokens = (systemPrompt.length() + request.length()) / 4 + outputTokens;
        try {
            budget.acquire(tokens);
        } catch (InterruptedException e) {
            Thread.currentThread().interrupt();
            throw new ResponseStatusException(HttpStatus.SERVICE_UNAVAILABLE, "The summary was interrupted");
        }
    }
}