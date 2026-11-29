package com.docmind.backend.service;

import org.junit.jupiter.api.Test;

import java.util.ArrayList;
import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;

class TokenBudgetTest {

    // A fake clock: sleeping moves the time forward, nobody really waits
    private final long[] now = {0};
    private final List<Long> sleeps = new ArrayList<>();
    private final TokenBudget.Sleeper sleeper = millis -> {
        sleeps.add(millis);
        now[0] += millis;
    };

    @Test
    void aLimitOfZeroNeverWaits() throws Exception {
        TokenBudget budget = new TokenBudget(0, () -> now[0], sleeper);

        for (int i = 0; i < 100; i++) {
            budget.acquire(100_000);
        }

        assertThat(sleeps).isEmpty();
    }

    @Test
    void callsThatFitIntoTheLimitDoNotWait() throws Exception {
        TokenBudget budget = new TokenBudget(1000, () -> now[0], sleeper);

        budget.acquire(400);
        budget.acquire(400);

        assertThat(sleeps).isEmpty();
    }

    @Test
    void waitsUntilTheOldestCallIsAMinuteOld() throws Exception {
        TokenBudget budget = new TokenBudget(1000, () -> now[0], sleeper);
        budget.acquire(400); // at time 0
        budget.acquire(400);
        now[0] = 10_000;

        budget.acquire(400); // 1,200 would be too much, so it waits for the call at time 0 to be 60 seconds old

        assertThat(sleeps).containsExactly(50_000L);
    }

    @Test
    void roomComesBackWhenOldCallsAreOlderThanAMinute() throws Exception {
        TokenBudget budget = new TokenBudget(1000, () -> now[0], sleeper);
        budget.acquire(900);
        now[0] = 61_000;

        budget.acquire(900);

        assertThat(sleeps).isEmpty();
    }

    @Test
    void aSingleCallBiggerThanTheLimitIsCappedAndDoesNotWaitForEver() throws Exception {
        TokenBudget budget = new TokenBudget(1000, () -> now[0], sleeper);

        budget.acquire(5000);
        assertThat(sleeps).isEmpty();

        budget.acquire(10); // the capped call used the whole minute
        assertThat(sleeps).containsExactly(60_000L);
    }
}