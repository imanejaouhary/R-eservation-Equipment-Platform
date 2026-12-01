package com.agri.user.exception;

public class AdminAccessBlockedException extends RuntimeException {

    private final long retryAfterSeconds;

    public AdminAccessBlockedException(String message, long retryAfterSeconds) {
        super(message);
        this.retryAfterSeconds = Math.max(1L, retryAfterSeconds);
    }

    public long getRetryAfterSeconds() {
        return retryAfterSeconds;
    }
}
