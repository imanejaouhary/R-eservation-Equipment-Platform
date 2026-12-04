package com.agri.user.repository;

import com.agri.user.entity.EmailVerificationToken;
import com.agri.user.entity.User;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface EmailVerificationTokenRepository extends JpaRepository<EmailVerificationToken, Long> {
    Optional<EmailVerificationToken> findByToken(String token);
    Optional<EmailVerificationToken> findTopByUserOrderByCreatedAtDesc(User user);
    Optional<EmailVerificationToken> findTopByUserAndCodeOrderByCreatedAtDesc(User user, String code);
    List<EmailVerificationToken> findByUserAndUsedFalse(User user);
}
