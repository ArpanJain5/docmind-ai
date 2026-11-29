package com.docmind.backend.service;

import java.util.ArrayDeque;
import java.util.Deque;
import java.util.function.LongSupplier;

// Keeps us under the "tokens per minute" limit of the AI service. Before an AI call we ask for
// the tokens we expect to use. If the last 60 seconds have no room for them, we wait.
// A limit of 0 (or less) means "no limit": nobody ever waits.
final class TokenBudget {

    private static final long WINDOW_MS = 60_000;

    @FunctionalInterface
    interface Sleeper {
        void sleep(long millis) throws InterruptedException;
    }

    private record Use(long time, int tokens) {
    }

    private final int limit;
    private final LongSupplier clock; // the time in milliseconds (a fake one in tests)
    private final Sleeper sleeper;
    private final Deque<Use> recent = new ArrayDeque<>();

    TokenBudget(int tokensPerMinute, LongSupplier clock, Sleeper sleeper) {
        this.limit = tokensPerMinute;
        this.clock = clock;
        this.sleeper = sleeper;
    }

    // Waits if needed, then writes the tokens down. One caller at a time, because the limit is
    // shared by everybody (all summaries together).
    synchronized void acquire(int tokens) throws InterruptedException {
        if (limit <= 0) {
            return;
        }
        int wanted = Math.min(tokens, limit); // a single call bigger than the limit must not wait for ever

        while (true) {
            long now = clock.getAsLong();
            while (!recent.isEmpty() && now - recent.peekFirst().time() >= WINDOW_MS) {
                recent.removeFirst();
            }
            int used = 0;
            for (Use use : recent) {
                used += use.tokens();
            }
            if (used + wanted <= limit) {
                recent.addLast(new Use(now, wanted));
                return;
            }
            // Wait until the oldest use is a minute old, then look again
            long wait = recent.peekFirst().time() + WINDOW_MS - now;
            sleeper.sleep(Math.max(wait, 1));
        }
    }
}