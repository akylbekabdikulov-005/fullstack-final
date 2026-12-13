package com.gamedemo.service;

import jakarta.enterprise.context.ApplicationScoped;

import java.time.Duration;
import java.util.ArrayDeque;
import java.util.Deque;
import java.util.concurrent.ConcurrentHashMap;

/**
 * Tiny in-memory sliding-window limiter, keyed by "bucket:ip". One backend instance, so memory is enough;
 * it resets on restart, which is acceptable for brute-force / spam damping.
 */
@ApplicationScoped
public class RateLimiter {

    private static final int MAX_KEYS = 50_000;
    private final ConcurrentHashMap<String, Deque<Long>> hits = new ConcurrentHashMap<>();

    /** Records an attempt and returns false when the key already used {@code max} attempts within {@code window}. */
    public boolean tryAcquire(String key, int max, Duration window) {
        long now = System.nanoTime();
        long cutoff = now - window.toNanos();
        if (hits.size() > MAX_KEYS) hits.clear(); // crude guard against key flooding
        Deque<Long> q = hits.computeIfAbsent(key, k -> new ArrayDeque<>());
        synchronized (q) {
            while (!q.isEmpty() && q.peekFirst() < cutoff) q.pollFirst();
            if (q.size() >= max) return false;
            q.addLast(now);
            return true;
        }
    }
}
