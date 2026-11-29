package com.docmind.backend.controller;

import com.docmind.backend.dto.SummaryResponse;
import com.docmind.backend.service.SummaryService;
import jakarta.annotation.PreDestroy;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.MediaType;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;
import org.springframework.web.servlet.mvc.method.annotation.SseEmitter;

import java.io.IOException;
import java.io.UncheckedIOException;
import java.util.Map;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;

@RestController
@RequestMapping("/api/documents/{id}/summary")
public class SummaryController {

    private static final Logger log = LoggerFactory.getLogger(SummaryController.class);

    // A long document can take many minutes on a free AI plan, so this is much longer than for a chat
    private static final long STREAM_TIMEOUT_MS = 30 * 60_000L;

    private final SummaryService summaryService;

    // Each summary gets its own cheap virtual thread (Java 21)
    private final ExecutorService executor = Executors.newVirtualThreadPerTaskExecutor();

    public SummaryController(SummaryService summaryService) {
        this.summaryService = summaryService;
    }

    @PreDestroy
    void shutdown() {
        executor.shutdown();
    }

    // The saved summary of one of my documents (404 when there is none yet)
    @GetMapping
    public SummaryResponse get(@AuthenticationPrincipal Jwt jwt, @PathVariable Long id) {
        return summaryService.getSummary(Long.valueOf(jwt.getSubject()), id);
    }

    // Writes (or writes again) the summary and tells about it as Server-Sent Events:
    //   progress  where we are: {phase: PARTS | COMBINING | WRITING, done, of}
    //   token     one piece of the final summary, many times
    //   done      the summary is complete and saved (or "error" if it failed)
    @PostMapping("/stream")
    public SseEmitter stream(@AuthenticationPrincipal Jwt jwt, @PathVariable Long id) {
        Long userId = Long.valueOf(jwt.getSubject());

        // Refused BEFORE streaming starts (404, 400, 422 or 409)
        SummaryService.Job job = summaryService.prepare(userId, id);

        SseEmitter emitter = new SseEmitter(STREAM_TIMEOUT_MS);
        emitter.onTimeout(emitter::complete);

        executor.execute(() -> {
            try {
                summaryService.run(job,
                        progress -> send(emitter, "progress", progress),
                        piece -> send(emitter, "token", Map.of("text", piece)));
                send(emitter, "done", Map.of());
            } catch (Exception e) {
                // Also when the browser left: the next send fails, and we stop paying for AI calls
                log.warn("Summary of document {} failed: {}", id, e.getMessage());
                try {
                    send(emitter, "error", Map.of("message", friendlyMessage(e)));
                } catch (RuntimeException ignored) {
                    // the browser is already gone
                }
            } finally {
                summaryService.finish(job); // the document can be summarized again
                emitter.complete();
            }
        });

        return emitter;
    }

    private void send(SseEmitter emitter, String event, Object data) {
        try {
            emitter.send(SseEmitter.event().name(event).data(data, MediaType.APPLICATION_JSON));
        } catch (IOException e) {
            throw new UncheckedIOException(e); // the browser disconnected
        }
    }

    private String friendlyMessage(Exception e) {
        if (e instanceof ResponseStatusException rse && rse.getStatusCode().value() == 502) {
            return "The AI service is unavailable right now. Please try again in a moment.";
        }
        return "Something went wrong. Please try again.";
    }
}