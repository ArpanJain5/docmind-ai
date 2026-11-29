package com.docmind.backend.service;

import org.junit.jupiter.api.Test;

import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;

class SummaryPlannerTest {

    // About 2,900 characters, like a page
    private static final String PAGE = "The weather is mild and the trains run on time. ".repeat(60);

    @Test
    void aLongDocumentIsCutIntoPartsThatFitTheLimit() {
        String document = (PAGE + "\f").repeat(14);

        List<String> parts = SummaryPlanner.parts(document, 6000);

        assertThat(parts.size()).isBetween(7, 9);
        assertThat(parts).allSatisfy(part -> {
            assertThat(part.length()).isLessThanOrEqualTo(6000);
            assertThat(part).isNotBlank();
        });
    }

    @Test
    void aShortTextIsOnePart() {
        assertThat(SummaryPlanner.parts("short text", 6000)).containsExactly("short text");
    }

    @Test
    void aTextOfOnlyBlanksHasNoParts() {
        assertThat(SummaryPlanner.parts("   \f  \f ", 6000)).isEmpty();
    }

    @Test
    void groupsFitTheLimitAndKeepTheOrder() {
        List<List<String>> groups = SummaryPlanner.group(List.of("aaaa", "bbbb", "cccc", "dddd"), 10);

        // two items joined need 4 + 2 + 4 = 10 characters
        assertThat(groups).containsExactly(List.of("aaaa", "bbbb"), List.of("cccc", "dddd"));
    }

    @Test
    void anItemThatIsTooLongOnItsOwnGetsAGroupOfItsOwn() {
        List<List<String>> groups = SummaryPlanner.group(List.of("x".repeat(50), "y"), 10);

        assertThat(groups).containsExactly(List.of("x".repeat(50)), List.of("y"));
        assertThat(SummaryPlanner.group(List.of(), 10)).isEmpty();
    }
}