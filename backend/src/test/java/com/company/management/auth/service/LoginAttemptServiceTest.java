package com.company.management.auth.service;

import org.junit.jupiter.api.Test;

import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.time.ZoneId;
import java.time.ZoneOffset;

import static org.assertj.core.api.Assertions.assertThat;

class LoginAttemptServiceTest {

    /** A clock the test can move forward. */
    private static final class MutableClock extends Clock {
        private Instant now = Instant.parse("2026-01-01T10:00:00Z");

        void advance(Duration duration) { now = now.plus(duration); }

        @Override public ZoneId getZone() { return ZoneOffset.UTC; }
        @Override public Clock withZone(ZoneId zone) { return this; }
        @Override public Instant instant() { return now; }
    }

    private static final String HOME = "203.0.113.7";
    private static final String ELSEWHERE = "198.51.100.9";

    private final MutableClock clock = new MutableClock();
    private final LoginAttemptService service = new LoginAttemptService(clock);

    @Test
    void blocksAfterFiveFailuresFromOneSourceUntilTheWindowHasPassed() {
        for (int i = 0; i < 4; i++) {
            service.recordFailure("user:1", HOME);
            clock.advance(Duration.ofMinutes(1));
        }
        assertThat(service.secondsUntilUnblocked("user:1", HOME)).isZero();

        service.recordFailure("user:1", HOME); // 5th failure; the first one was 4 minutes ago
        assertThat(service.secondsUntilUnblocked("user:1", HOME)).isEqualTo(Duration.ofMinutes(11).toSeconds());

        clock.advance(Duration.ofMinutes(11)); // the first failure leaves the 15-minute window
        assertThat(service.secondsUntilUnblocked("user:1", HOME)).isZero();
    }

    @Test
    void failuresFromOneSourceDoNotLockTheAccountOutEverywhere() {
        for (int i = 0; i < 5; i++) service.recordFailure("user:1", ELSEWHERE);

        assertThat(service.secondsUntilUnblocked("user:1", ELSEWHERE)).isPositive();
        assertThat(service.secondsUntilUnblocked("user:1", HOME)).isZero();
    }

    @Test
    void tenFailuresAcrossSourcesBlockTheAccountEverywhere() {
        for (int i = 0; i < 10; i++) service.recordFailure("user:1", "192.0.2." + i);

        assertThat(service.secondsUntilUnblocked("user:1", HOME)).isPositive();
        assertThat(service.secondsUntilUnblocked("user:2", HOME)).isZero();
    }

    @Test
    void directCallsWithoutASourceShareOneBudget() {
        for (int i = 0; i < 5; i++) service.recordFailure("user:1", null);

        assertThat(service.secondsUntilUnblocked("user:1", null)).isPositive();
        assertThat(service.secondsUntilUnblocked("user:1", " ")).isPositive();
    }

    @Test
    void accountKeyIsTrimmedAndCaseInsensitive() {
        for (int i = 0; i < 5; i++) service.recordFailure("name:Alice@Example.com ", HOME);

        assertThat(service.secondsUntilUnblocked("name:alice@example.com", HOME)).isPositive();
        assertThat(service.secondsUntilUnblocked("name:bob", HOME)).isZero();
    }

    @Test
    void successClearsThatSourceButNotTheAccountWideCount() {
        for (int i = 0; i < 5; i++) service.recordFailure("user:1", ELSEWHERE);
        for (int i = 0; i < 4; i++) service.recordFailure("user:1", HOME);
        service.recordSuccess("user:1", HOME);

        assertThat(service.secondsUntilUnblocked("user:1", HOME)).isZero();
        // The account-wide count still holds the 9 failures, so one more from anywhere blocks the account.
        service.recordFailure("user:1", "192.0.2.1");
        assertThat(service.secondsUntilUnblocked("user:1", HOME)).isPositive();
    }

    @Test
    void failuresOlderThanTheWindowDoNotCount() {
        for (int i = 0; i < 4; i++) service.recordFailure("user:1", HOME);
        clock.advance(Duration.ofMinutes(16));
        service.recordFailure("user:1", HOME);

        assertThat(service.secondsUntilUnblocked("user:1", HOME)).isZero();
    }
}
