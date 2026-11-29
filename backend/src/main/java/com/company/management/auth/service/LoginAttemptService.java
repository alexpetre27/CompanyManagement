package com.company.management.auth.service;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Component;

import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.util.ArrayDeque;
import java.util.Deque;
import java.util.HashMap;
import java.util.Locale;
import java.util.Map;

/**
 * Brute-force protection for the password login, in two tiers that are both counted over {@link #WINDOW}:
 * <ul>
 *   <li>per account and source: {@link #MAX_FAILURES_PER_SOURCE} failures from one client block that
 *       client, so a stranger mistyping (or guessing) does not lock the real user out of their own device;</li>
 *   <li>per account: {@link #MAX_FAILURES_PER_ACCOUNT} failures from any number of sources block the
 *       account, which caps guessing even when the attacker rotates (or forges) client addresses.</li>
 * </ul>
 * The account key is chosen by the caller: the user id when the identifier matches a user, so a username
 * and an e-mail address share one budget. The source is the client IP that the trusted Next.js server
 * forwards, or {@code null} for direct API calls, which then share one "direct" source.
 * In-memory, which is enough for this single-instance deployment.
 */
@Component
public class LoginAttemptService {

    static final int MAX_FAILURES_PER_SOURCE = 5;
    static final int MAX_FAILURES_PER_ACCOUNT = 10;
    static final Duration WINDOW = Duration.ofMinutes(15);
    /** Above this many tracked keys, expired entries are purged (bounds memory under a spray attack). */
    private static final int PURGE_THRESHOLD = 10_000;
    private static final String DIRECT_SOURCE = "direct";

    /** Failure timestamps per key, oldest first, only those still inside the window. */
    private final Map<String, Deque<Instant>> failures = new HashMap<>();
    private final Clock clock;

    @Autowired
    public LoginAttemptService() {
        this(Clock.systemUTC());
    }

    LoginAttemptService(Clock clock) {
        this.clock = clock;
    }

    /** @return seconds until this account may try again from this source, or 0 if it is not blocked. */
    public synchronized long secondsUntilUnblocked(String account, String source) {
        Instant now = clock.instant();
        return Math.max(
                secondsBlocked(sourceKey(account, source), MAX_FAILURES_PER_SOURCE, now),
                secondsBlocked(accountKey(account), MAX_FAILURES_PER_ACCOUNT, now));
    }

    public synchronized void recordFailure(String account, String source) {
        Instant now = clock.instant();
        if (failures.size() > PURGE_THRESHOLD) {
            Instant cutoff = now.minus(WINDOW);
            failures.values().removeIf(deque -> prune(deque, cutoff));
        }
        add(sourceKey(account, source), MAX_FAILURES_PER_SOURCE, now);
        add(accountKey(account), MAX_FAILURES_PER_ACCOUNT, now);
    }

    /**
     * Clears this source's failures only. The account-wide count is left to expire, so a successful login
     * by the real user does not hand an attacker a fresh budget.
     */
    public synchronized void recordSuccess(String account, String source) {
        failures.remove(sourceKey(account, source));
    }

    private long secondsBlocked(String key, int limit, Instant now) {
        Deque<Instant> recent = recentFailures(key, now);
        if (recent == null || recent.size() < limit) {
            return 0;
        }
        // Once the failure that is limit-th from the end expires, fewer than `limit` remain.
        Instant deciding = recent.stream().skip(recent.size() - limit).findFirst().orElseThrow();
        return Math.max(1, Duration.between(now, deciding.plus(WINDOW)).toSeconds());
    }

    private void add(String key, int limit, Instant now) {
        Deque<Instant> recent = recentFailures(key, now);
        if (recent == null) {
            recent = new ArrayDeque<>();
            failures.put(key, recent);
        }
        recent.addLast(now);
        while (recent.size() > limit) {
            recent.removeFirst(); // older ones can never decide the block
        }
    }

    /** Drops expired timestamps; returns null (and forgets the key) when none are left. */
    private Deque<Instant> recentFailures(String key, Instant now) {
        Deque<Instant> deque = failures.get(key);
        if (deque == null) return null;
        if (prune(deque, now.minus(WINDOW))) {
            failures.remove(key);
            return null;
        }
        return deque;
    }

    /** Removes timestamps at or before the cutoff; @return true if nothing is left. */
    private static boolean prune(Deque<Instant> deque, Instant cutoff) {
        while (!deque.isEmpty() && !deque.peekFirst().isAfter(cutoff)) {
            deque.removeFirst();
        }
        return deque.isEmpty();
    }

    static String normalize(String value) {
        return value == null ? "" : value.trim().toLowerCase(Locale.ROOT);
    }

    private static String accountKey(String account) {
        return "account|" + normalize(account);
    }

    private static String sourceKey(String account, String source) {
        String from = source == null || source.isBlank() ? DIRECT_SOURCE : normalize(source);
        return "source|" + normalize(account) + "|" + from;
    }
}
