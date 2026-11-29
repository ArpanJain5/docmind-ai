package com.docmind.backend.service;

import com.docmind.backend.ai.AiException;
import com.docmind.backend.ai.AiService;
import com.docmind.backend.dto.SummaryProgress;
import com.docmind.backend.dto.SummaryResponse;
import com.docmind.backend.model.Document;
import com.docmind.backend.model.DocumentStatus;
import com.docmind.backend.repository.DocumentRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.mockito.junit.jupiter.MockitoSettings;
import org.mockito.quality.Strictness;
import org.springframework.web.server.ResponseStatusException;

import java.time.Instant;
import java.util.ArrayList;
import java.util.Collections;
import java.util.List;
import java.util.Optional;
import java.util.concurrent.atomic.AtomicInteger;
import java.util.function.Consumer;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.catchThrowable;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyList;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.atLeast;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.times;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

/**
 * Tests the summary STEPS with a pretend database and a pretend AI.
 * No Spring, no MySQL, no internet.
 */
@ExtendWith(MockitoExtension.class)
@MockitoSettings(strictness = Strictness.LENIENT)
class SummaryServiceTest {

    private static final Long USER_ID = 1L;
    private static final Long DOCUMENT_ID = 3L;

    @Mock
    private DocumentRepository documentRepository;
    @Mock
    private AiService aiService;

    private SummaryService service;
    private final List<SummaryProgress> progress = new ArrayList<>();
    private final List<String> tokens = new ArrayList<>();

    @BeforeEach
    void setUp() {
        // Parts of about 1,000 characters, at most 5 parts, and no token limit
        service = new SummaryService(documentRepository, aiService, 1000, 5,
                new TokenBudget(0, () -> 0L, millis -> { }));
        when(documentRepository.findByIdAndUserId(DOCUMENT_ID, USER_ID)).thenReturn(Optional.of(document()));
    }

    private static Document document() {
        Document document = new Document(null, "report.pdf", "stored.pdf", 10);
        document.setId(DOCUMENT_ID);
        document.setStatus(DocumentStatus.READY);
        return document;
    }

    private void documentWithText(String text) {
        when(documentRepository.findTextByIdAndUserId(DOCUMENT_ID, USER_ID)).thenReturn(Optional.of(text));
    }

    // 48 characters per sentence
    private static String text(int sentences) {
        return "The weather is mild and the trains run on time. ".repeat(sentences);
    }

    // Every partial summary is "partial-1", "partial-2" and so on. The final summary is "Hello world".
    private void aiAnswers() {
        AtomicInteger counter = new AtomicInteger();
        when(aiService.complete(anyString(), anyList()))
                .thenAnswer(invocation -> "partial-" + counter.incrementAndGet());
        when(aiService.stream(anyString(), anyList(), any())).thenAnswer(invocation -> {
            Consumer<String> onToken = invocation.getArgument(2);
            onToken.accept("Hello ");
            onToken.accept("world");
            return "Hello world";
        });
    }

    private String run(SummaryService.Job job) {
        return service.run(job, progress::add, tokens::add);
    }

    private static int statusOf(Throwable error) {
        assertThat(error).isInstanceOf(ResponseStatusException.class);
        return ((ResponseStatusException) error).getStatusCode().value();
    }

    // ---------- the steps ----------

    @Test
    void aShortDocumentIsSummarizedInOneStep() {
        documentWithText(text(10)); // 480 characters
        aiAnswers();

        String summary = run(service.prepare(USER_ID, DOCUMENT_ID));

        assertThat(summary).isEqualTo("Hello world");
        verify(aiService, never()).complete(anyString(), anyList());
        assertThat(progress).extracting(SummaryProgress::phase).containsExactly("WRITING");
        verify(documentRepository).saveSummary(eq(DOCUMENT_ID), eq(USER_ID), eq("Hello world"), any(Instant.class));
    }

    @Test
    void aLongDocumentIsSummarizedPartByPartAndThenCombined() {
        documentWithText(text(75)); // 3,600 characters
        aiAnswers();
        SummaryService.Job job = service.prepare(USER_ID, DOCUMENT_ID);
        int parts = job.parts().size();
        assertThat(parts).isBetween(3, 5);

        run(job);

        verify(aiService, times(parts)).complete(anyString(), anyList()); // one call for every part
        List<String> expected = new ArrayList<>(Collections.nCopies(parts + 1, "PARTS"));
        expected.add("WRITING");
        assertThat(progress).extracting(SummaryProgress::phase).containsExactlyElementsOf(expected);

        ArgumentCaptor<String> finalPrompt = ArgumentCaptor.forClass(String.class);
        verify(aiService).stream(finalPrompt.capture(), anyList(), any());
        assertThat(finalPrompt.getValue()).contains("summaries of the consecutive parts");
        assertThat(finalPrompt.getValue()).contains("partial-1").contains("partial-" + parts);
    }

    @Test
    void theFinalSummaryIsStreamedToTheCaller() {
        documentWithText(text(75));
        aiAnswers();

        run(service.prepare(USER_ID, DOCUMENT_ID));

        assertThat(tokens).containsExactly("Hello ", "world");
    }

    @Test
    void manyBigPartialSummariesAreCombinedInStepsBeforeTheFinalOne() {
        documentWithText(text(75));
        aiAnswers();
        when(aiService.complete(anyString(), anyList())).thenReturn("x".repeat(4000)); // every partial summary is big
        SummaryService.Job job = service.prepare(USER_ID, DOCUMENT_ID);
        int parts = job.parts().size();

        run(job);

        assertThat(progress).extracting(SummaryProgress::phase).contains("COMBINING");
        verify(aiService, atLeast(parts + 1)).complete(anyString(), anyList());
        ArgumentCaptor<String> finalPrompt = ArgumentCaptor.forClass(String.class);
        verify(aiService).stream(finalPrompt.capture(), anyList(), any());
        assertThat(finalPrompt.getValue().length()).isLessThan(13_000); // it fits into one request
    }

    // ---------- what is refused ----------

    @Test
    void aStrangersDocumentIsNotFound() {
        Throwable error = catchThrowable(() -> service.prepare(2L, DOCUMENT_ID));

        assertThat(statusOf(error)).isEqualTo(404);
    }

    @Test
    void aDocumentWithoutTextCannotBeSummarized() {
        Document scan = document();
        scan.setStatus(DocumentStatus.NO_TEXT);
        when(documentRepository.findByIdAndUserId(DOCUMENT_ID, USER_ID)).thenReturn(Optional.of(scan));

        Throwable error = catchThrowable(() -> service.prepare(USER_ID, DOCUMENT_ID));

        assertThat(statusOf(error)).isEqualTo(400);
    }

    @Test
    void aDocumentThatIsTooLongIsRefused() {
        documentWithText(text(200)); // 9,600 characters: about 10 parts, and 5 is the limit

        Throwable error = catchThrowable(() -> service.prepare(USER_ID, DOCUMENT_ID));

        assertThat(statusOf(error)).isEqualTo(422);
    }

    @Test
    void onlyOneSummaryPerDocumentIsWrittenAtATime() {
        documentWithText(text(10));
        SummaryService.Job first = service.prepare(USER_ID, DOCUMENT_ID);

        Throwable error = catchThrowable(() -> service.prepare(USER_ID, DOCUMENT_ID));
        assertThat(statusOf(error)).isEqualTo(409);

        service.finish(first);
        assertThat(service.prepare(USER_ID, DOCUMENT_ID)).isNotNull(); // free again
    }

    // ---------- when things go wrong ----------

    @Test
    void aFailingAiGivesBadGatewaySavesNothingAndFreesTheDocument() {
        documentWithText(text(75));
        when(aiService.complete(anyString(), anyList())).thenThrow(new AiException("provider is down"));
        SummaryService.Job job = service.prepare(USER_ID, DOCUMENT_ID);

        Throwable error = catchThrowable(() -> run(job));
        service.finish(job);

        assertThat(statusOf(error)).isEqualTo(502);
        verify(documentRepository, never()).saveSummary(any(), any(), anyString(), any());
        assertThat(service.prepare(USER_ID, DOCUMENT_ID)).isNotNull(); // can be tried again
    }

    @Test
    void everyAiCallWaitsForTheTokenBudget() {
        long[] now = {0};
        List<Long> sleeps = new ArrayList<>();
        service = new SummaryService(documentRepository, aiService, 1000, 5,
                new TokenBudget(1000, () -> now[0], millis -> {
                    sleeps.add(millis);
                    now[0] += millis;
                }));
        documentWithText(text(75));
        aiAnswers();

        run(service.prepare(USER_ID, DOCUMENT_ID));

        assertThat(sleeps).isNotEmpty(); // a call of about 750 tokens does not fit twice into 1,000 tokens a minute
    }

    // ---------- reading a saved summary ----------

    @Test
    void aSavedSummaryIsReturned() {
        Document withSummary = document();
        withSummary.setSummary("The summary");
        withSummary.setSummarizedAt(Instant.parse("2026-11-27T10:00:00Z"));
        when(documentRepository.findByIdAndUserId(DOCUMENT_ID, USER_ID)).thenReturn(Optional.of(withSummary));

        SummaryResponse response = service.getSummary(USER_ID, DOCUMENT_ID);

        assertThat(response.summary()).isEqualTo("The summary");
        assertThat(response.createdAt()).isEqualTo(Instant.parse("2026-11-27T10:00:00Z"));
    }

    @Test
    void noSummaryYetIsNotFound() {
        Throwable error = catchThrowable(() -> service.getSummary(USER_ID, DOCUMENT_ID));

        assertThat(statusOf(error)).isEqualTo(404);
    }
}