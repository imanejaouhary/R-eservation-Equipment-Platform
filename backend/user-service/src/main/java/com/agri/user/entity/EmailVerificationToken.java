package com.agri.user.entity;

import jakarta.persistence.*;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;
import java.security.SecureRandom;
import java.time.LocalDateTime;
import java.util.Base64;

@Entity
@Table(name = "email_verification_tokens")
@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class EmailVerificationToken {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, unique = true, updatable = false)
    private String token;

    @Column(length = 6)
    private String code;

    // Multiple tokens per user allowed (ManyToOne)
    @ManyToOne(fetch = FetchType.EAGER)
    @JoinColumn(name = "user_id", nullable = false)
    private User user;

    @Column(nullable = false)
    private LocalDateTime expiryDate;

    @Builder.Default
    @Column(nullable = false)
    private boolean used = false;

    // Timestamp when token was generated (for anti‑spam)
    @Column(nullable = false, updatable = false)
    private LocalDateTime createdAt;

    private static final SecureRandom SECURE_RANDOM = new SecureRandom();

    public static EmailVerificationToken create(User user, int hoursValid) {
        LocalDateTime now = LocalDateTime.now();
        byte[] randomBytes = new byte[32];
        SECURE_RANDOM.nextBytes(randomBytes);
        String secureToken = Base64.getUrlEncoder().withoutPadding().encodeToString(randomBytes);
        String otpCode = String.format("%06d", SECURE_RANDOM.nextInt(1_000_000));
        return EmailVerificationToken.builder()
                .token(secureToken)
                .code(otpCode)
                .user(user)
                .expiryDate(now.plusHours(hoursValid))
                .createdAt(now)
                .used(false)
                .build();
    }
}
