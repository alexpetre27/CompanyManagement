package com.company.management.common.exception;

import org.springframework.stereotype.Component;

import java.util.concurrent.atomic.AtomicLong;

/** Counts unexpected server errors (HTTP 5xx) since startup; surfaced on the admin dashboard. Client errors (4xx) are not counted. */
@Component
public class ErrorCounter {

    private final AtomicLong count = new AtomicLong();

    public void increment() {
        count.incrementAndGet();
    }

    public long get() {
        return count.get();
    }
}
