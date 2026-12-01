package com.agri.user.service;

import com.agri.user.dto.AdminAccessVerifyResponse;
import com.agri.user.exception.AdminAccessBlockedException;
import com.agri.user.util.JwtUtil;
import io.jsonwebtoken.Claims;
import io.jsonwebtoken.JwtException;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.time.Duration;
import java.time.Instant;
import java.util.Date;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;

@Service
public class AdminAccessService {

    private static final Logger log = LoggerFactory.getLogger(AdminAccessService.class);
    private static final String GLOBAL_BUCKET_KEY = "__GLOBAL__";

    private final JwtUtil jwtUtil;
    private final String configuredAccessCode;
    private final int maxAttempts;
    private final Duration lockoutDuration;

    private final Map<String, AttemptTracker> codeAttemptTrackers = new ConcurrentHashMap<>();
    private final Map<String, AttemptTracker> loginAttemptTrackers = new ConcurrentHashMap<>();
    private final Map<String, Instant> consumedGateTokens = new ConcurrentHashMap<>();

    public AdminAccessService(
            JwtUtil jwtUtil,
            @Value("${app.admin.access-code:}") String configuredAccessCode,
            @Value("${app.admin.max-attempts:5}") int maxAttempts,
            @Value("${app.admin.lockout-minutes:15}") long lockoutMinutes) {
        this.jwtUtil = jwtUtil;
        this.configuredAccessCode = configuredAccessCode != null ? configuredAccessCode.trim() : "";
        this.maxAttempts = Math.max(1, maxAttempts);
        this.lockoutDuration = Duration.ofMinutes(Math.max(1L, lockoutMinutes));
    }

    public AdminAccessVerifyResponse verifyAccessCode(String submittedCode, String clientKey) {
        if (configuredAccessCode.isBlank()) {
            log.error("ADMIN_ACCESS_CODE is not configured on user-service");
            throw new ResponseStatusException(
                    HttpStatus.SERVICE_UNAVAILABLE,
                    "L'accès administrateur n'est pas configuré sur le serveur.");
        }

        String normalizedClient = normalizeClientKey(clientKey);
        Instant now = Instant.now();

        enforceNotLocked(codeAttemptTrackers, normalizedClient, now);
        enforceNotLocked(codeAttemptTrackers, GLOBAL_BUCKET_KEY, now);

        String trimmedSubmitted = submittedCode != null ? submittedCode.trim() : "";
        boolean matched = !trimmedSubmitted.isEmpty() && MessageDigest.isEqual(
                configuredAccessCode.getBytes(StandardCharsets.UTF_8),
                trimmedSubmitted.getBytes(StandardCharsets.UTF_8));

        if (!matched) {
            log.warn("Invalid admin access code attempt from client={}", normalizedClient);
            int remaining = recordFailure(codeAttemptTrackers, normalizedClient, maxAttempts, now);
            recordFailure(codeAttemptTrackers, GLOBAL_BUCKET_KEY, Math.max(maxAttempts * 4, 20), now);

            if (remaining <= 0) {
                long seconds = lockoutDuration.toSeconds();
                throw new AdminAccessBlockedException(
                        "Trop de tentatives échouées. L'accès administrateur est temporairement bloqué pour "
                                + lockoutDuration.toMinutes() + " minute(s).",
                        seconds);
            }

            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "Code d'accès administrateur invalide. Tentatives restantes : " + remaining + ".");
        }

        codeAttemptTrackers.remove(normalizedClient);
        codeAttemptTrackers.remove(GLOBAL_BUCKET_KEY);

        String gateToken = jwtUtil.generateAdminGateToken();
        return new AdminAccessVerifyResponse(
                true,
                gateToken,
                jwtUtil.getAdminGateExpirationSeconds(),
                "Code d'accès administrateur validé."
        );
    }

    public GateTokenInfo validateAdminGateToken(String gateToken) {
        if (gateToken == null || gateToken.isBlank()) {
            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "Validation du code secret administrateur requise.");
        }
        try {
            Claims claims = jwtUtil.parseAndValidateAdminGateToken(gateToken.trim());
            String jti = claims.getId();
            cleanupExpiredConsumedTokens();
            if (jti == null || consumedGateTokens.containsKey(jti)) {
                throw new ResponseStatusException(
                        HttpStatus.FORBIDDEN,
                        "Session d'accès administrateur déjà utilisée ou invalide. Veuillez saisir à nouveau le code secret.");
            }
            Date exp = claims.getExpiration();
            Instant expiresAt = exp != null ? exp.toInstant() : Instant.now().plusSeconds(600);
            return new GateTokenInfo(jti, expiresAt);
        } catch (ResponseStatusException ex) {
            throw ex;
        } catch (JwtException | IllegalArgumentException ex) {
            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "Session d'accès administrateur expirée ou invalide. Veuillez saisir à nouveau le code secret.");
        }
    }

    public void consumeAdminGateToken(GateTokenInfo tokenInfo) {
        if (tokenInfo != null && tokenInfo.jti() != null) {
            consumedGateTokens.put(tokenInfo.jti(), tokenInfo.expiresAt());
        }
    }

    public void ensureAdminLoginAllowed(String clientKey) {
        String normalizedClient = normalizeClientKey(clientKey);
        Instant now = Instant.now();
        enforceNotLocked(loginAttemptTrackers, normalizedClient, now);
    }

    public void recordFailedAdminLogin(String clientKey) {
        String normalizedClient = normalizeClientKey(clientKey);
        Instant now = Instant.now();
        int remaining = recordFailure(loginAttemptTrackers, normalizedClient, maxAttempts, now);
        if (remaining <= 0) {
            throw new AdminAccessBlockedException(
                    "Trop de tentatives de connexion administrateur échouées. Veuillez patienter "
                            + lockoutDuration.toMinutes() + " minute(s).",
                    lockoutDuration.toSeconds());
        }
    }

    public void clearAdminLoginFailures(String clientKey) {
        loginAttemptTrackers.remove(normalizeClientKey(clientKey));
    }

    public void resetRateLimits() {
        codeAttemptTrackers.clear();
        loginAttemptTrackers.clear();
        consumedGateTokens.clear();
    }

    private void enforceNotLocked(Map<String, AttemptTracker> trackers, String key, Instant now) {
        AttemptTracker tracker = trackers.get(key);
        if (tracker == null) {
            return;
        }
        synchronized (tracker) {
            if (tracker.lockedUntil != null) {
                if (now.isBefore(tracker.lockedUntil)) {
                    long retryAfterSeconds = Math.max(1L, Duration.between(now, tracker.lockedUntil).toSeconds());
                    long waitMinutes = Math.max(1L, (retryAfterSeconds + 59L) / 60L);
                    throw new AdminAccessBlockedException(
                            "Trop de tentatives échouées. Veuillez réessayer dans " + waitMinutes + " minute(s).",
                            retryAfterSeconds);
                }
                tracker.failedAttempts = 0;
                tracker.lockedUntil = null;
            }
        }
    }

    private int recordFailure(Map<String, AttemptTracker> trackers, String key, int limit, Instant now) {
        AttemptTracker tracker = trackers.computeIfAbsent(key, k -> new AttemptTracker());
        synchronized (tracker) {
            if (tracker.lockedUntil != null && !now.isBefore(tracker.lockedUntil)) {
                tracker.failedAttempts = 0;
                tracker.lockedUntil = null;
            }
            tracker.failedAttempts++;
            if (tracker.failedAttempts >= limit) {
                tracker.lockedUntil = now.plus(lockoutDuration);
                return 0;
            }
            return limit - tracker.failedAttempts;
        }
    }

    private void cleanupExpiredConsumedTokens() {
        Instant now = Instant.now();
        consumedGateTokens.entrySet().removeIf(entry -> entry.getValue().isBefore(now));
    }

    private String normalizeClientKey(String clientKey) {
        if (clientKey == null || clientKey.isBlank()) {
            return "unknown";
        }
        return clientKey.trim();
    }

    private static final class AttemptTracker {
        private int failedAttempts = 0;
        private Instant lockedUntil = null;
    }

    public record GateTokenInfo(String jti, Instant expiresAt) {}
}
