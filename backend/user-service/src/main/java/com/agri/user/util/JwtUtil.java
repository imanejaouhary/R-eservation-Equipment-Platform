package com.agri.user.util;

import io.jsonwebtoken.Claims;
import io.jsonwebtoken.JwtException;
import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.SignatureAlgorithm;
import io.jsonwebtoken.security.Keys;
import org.springframework.stereotype.Component;

import javax.crypto.SecretKey;
import java.util.Date;
import java.util.HashMap;
import java.util.Map;
import java.util.UUID;

@Component
public class JwtUtil {
    private static final String CLAIM_TOKEN_TYPE = "tokenType";
    private static final String TOKEN_TYPE_USER_AUTH = "USER_AUTH";
    private static final String TOKEN_TYPE_ADMIN_GATE = "ADMIN_GATE";
    private static final String ADMIN_GATE_SUBJECT = "admin-gate";

    // In a real app, externalize this secret
    private final SecretKey secretKey = Keys.secretKeyFor(SignatureAlgorithm.HS256);
    private final SecretKey adminGateSecretKey = Keys.secretKeyFor(SignatureAlgorithm.HS256);
    private final long expirationMs = 86400000L; // 1 day
    private final long adminGateExpirationMs = 600000L; // 10 minutes

    public String generateToken(Long userId, String username, String role) {
        Map<String, Object> claims = new HashMap<>();
        claims.put("role", role);
        claims.put("username", username);
        claims.put(CLAIM_TOKEN_TYPE, TOKEN_TYPE_USER_AUTH);
        return Jwts.builder()
                .setClaims(claims)
                .setSubject(String.valueOf(userId))
                .setIssuedAt(new Date())
                .setExpiration(new Date(System.currentTimeMillis() + expirationMs))
                .signWith(secretKey)
                .compact();
    }

    public Long extractUserId(String token) {
        Claims claims = Jwts.parser()
                .verifyWith(secretKey)
                .build()
                .parseSignedClaims(token)
                .getPayload();
        Object tokenType = claims.get(CLAIM_TOKEN_TYPE);
        if (TOKEN_TYPE_ADMIN_GATE.equals(tokenType)) {
            throw new JwtException("Admin gate token cannot be used as user authentication token");
        }
        return Long.valueOf(claims.getSubject());
    }

    public String generateAdminGateToken() {
        Map<String, Object> claims = new HashMap<>();
        claims.put(CLAIM_TOKEN_TYPE, TOKEN_TYPE_ADMIN_GATE);
        return Jwts.builder()
                .setClaims(claims)
                .setId(UUID.randomUUID().toString())
                .setSubject(ADMIN_GATE_SUBJECT)
                .setIssuedAt(new Date())
                .setExpiration(new Date(System.currentTimeMillis() + adminGateExpirationMs))
                .signWith(adminGateSecretKey)
                .compact();
    }

    public Claims parseAndValidateAdminGateToken(String token) {
        Claims claims = Jwts.parser()
                .verifyWith(adminGateSecretKey)
                .build()
                .parseSignedClaims(token)
                .getPayload();
        if (!TOKEN_TYPE_ADMIN_GATE.equals(claims.get(CLAIM_TOKEN_TYPE))
                || !ADMIN_GATE_SUBJECT.equals(claims.getSubject())) {
            throw new JwtException("Invalid admin gate token");
        }
        return claims;
    }

    public long getAdminGateExpirationSeconds() {
        return adminGateExpirationMs / 1000L;
    }
}
