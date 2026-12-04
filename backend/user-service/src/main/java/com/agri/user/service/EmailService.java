package com.agri.user.service;

import com.agri.user.entity.EmailVerificationToken;
import com.agri.user.entity.User;
import com.agri.user.repository.EmailVerificationTokenRepository;
import com.agri.user.repository.UserRepository;
import jakarta.mail.MessagingException;
import jakarta.mail.internet.MimeMessage;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.mail.MailException;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.mail.javamail.MimeMessageHelper;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.time.Duration;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

@Service
public class EmailService {

    private static final Logger log = LoggerFactory.getLogger(EmailService.class);

    private final JavaMailSender mailSender;
    private final EmailVerificationTokenRepository tokenRepository;
    private final UserRepository userRepository;

    @Value("${app.frontend-url:http://localhost:5173}")
    private String frontendUrl;

    @Value("${app.mail.from:noreply@agriloc.fr}")
    private String configuredFromAddress;

    @Value("${spring.mail.host:}")
    private String mailHost;

    @Value("${spring.mail.port:0}")
    private int mailPort;

    @Value("${spring.mail.username:}")
    private String mailUsername;

    @Value("${spring.mail.password:}")
    private String mailPassword;

    @Value("${spring.mail.properties.mail.smtp.auth:false}")
    private boolean smtpAuth;

    public EmailService(JavaMailSender mailSender,
                        EmailVerificationTokenRepository tokenRepository,
                        UserRepository userRepository) {
        this.mailSender = mailSender;
        this.tokenRepository = tokenRepository;
        this.userRepository = userRepository;
    }

    public Optional<EmailVerificationToken> findByToken(String token) {
        return tokenRepository.findByToken(token);
    }

    public Optional<EmailVerificationToken> findLatestByUser(User user) {
        return tokenRepository.findTopByUserOrderByCreatedAtDesc(user);
    }

    public EmailVerificationToken saveToken(EmailVerificationToken token) {
        return tokenRepository.save(token);
    }

    public void invalidateOldTokens(User user) {
        List<EmailVerificationToken> activeTokens = tokenRepository.findByUserAndUsedFalse(user);
        if (!activeTokens.isEmpty()) {
            activeTokens.forEach(token -> token.setUsed(true));
            tokenRepository.saveAll(activeTokens);
        }
    }

    @Transactional
    public String verifyEmailToken(String token) {
        if (token == null || token.isBlank()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Token manquant.");
        }
        EmailVerificationToken ev = tokenRepository.findByToken(token.trim())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Token invalide ou expiré."));

        if (ev.isUsed()) {
            throw new ResponseStatusException(HttpStatus.GONE, "Token déjà utilisé.");
        }
        if (ev.getExpiryDate().isBefore(LocalDateTime.now())) {
            throw new ResponseStatusException(HttpStatus.GONE, "Token expiré.");
        }

        User user = ev.getUser();
        user.setEmailVerified(true);
        userRepository.save(user);

        ev.setUsed(true);
        tokenRepository.save(ev);
        return "Email vérifié avec succès.";
    }

    @Transactional
    public String verifyEmailCode(String email, String code) {
        if (email == null || email.isBlank() || code == null || code.isBlank()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Email et code de vérification requis.");
        }
        String trimmed = email.trim();
        User user = userRepository.findByEmailIgnoreCase(trimmed)
                .or(() -> userRepository.findByUsernameIgnoreCase(trimmed))
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Utilisateur introuvable."));

        if (user.isEmailVerified()) {
            return "Email déjà vérifié.";
        }

        EmailVerificationToken ev = tokenRepository
                .findTopByUserAndCodeOrderByCreatedAtDesc(user, code.trim())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.BAD_REQUEST, "Code de vérification invalide."));

        if (ev.isUsed()) {
            throw new ResponseStatusException(HttpStatus.GONE, "Ce code a déjà été utilisé.");
        }
        if (ev.getExpiryDate().isBefore(LocalDateTime.now())) {
            throw new ResponseStatusException(HttpStatus.GONE, "Ce code a expiré. Demandez un nouveau code.");
        }

        user.setEmailVerified(true);
        userRepository.save(user);

        ev.setUsed(true);
        tokenRepository.save(ev);
        return "Email vérifié avec succès ! Vous pouvez maintenant vous connecter.";
    }

    @Transactional(rollbackFor = Exception.class)
    public String resendVerificationEmail(String email) {
        if (email == null || email.isBlank()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Email requis.");
        }
        String trimmed = email.trim();
        Optional<User> optUser = userRepository.findByEmailIgnoreCase(trimmed)
                .or(() -> userRepository.findByUsernameIgnoreCase(trimmed));
        if (optUser.isEmpty()) {
            return "Si un compte existe, un code de vérification a été envoyé.";
        }
        User user = optUser.get();
        if (user.isEmailVerified()) {
            return "Email déjà vérifié.";
        }
        Optional<EmailVerificationToken> latest = tokenRepository.findTopByUserOrderByCreatedAtDesc(user);
        if (latest.isPresent()) {
            Duration since = Duration.between(latest.get().getCreatedAt(), LocalDateTime.now());
            if (since.getSeconds() < 60) {
                throw new ResponseStatusException(
                        HttpStatus.TOO_MANY_REQUESTS,
                        "Veuillez attendre " + (60 - since.getSeconds()) + " secondes avant de demander un nouveau code.");
            }
        }
        invalidateOldTokens(user);
        EmailVerificationToken newToken = EmailVerificationToken.create(user, 24);
        tokenRepository.save(newToken);
        sendVerificationEmail(user, newToken.getToken(), newToken.getCode());
        return "Un nouveau code de vérification a été envoyé à " + user.getEmail() + ".";
    }

    public void sendVerificationEmail(User user, String token) {
        String code = tokenRepository.findByToken(token)
                .map(EmailVerificationToken::getCode)
                .orElse("");
        sendVerificationEmail(user, token, code);
    }

    public void sendVerificationEmail(User user, String token, String code) {
        validateSmtpConfiguration();

        String baseUrl = (frontendUrl != null && frontendUrl.endsWith("/"))
                ? frontendUrl.substring(0, frontendUrl.length() - 1)
                : frontendUrl;
        String verificationLink = baseUrl + "/verify-email?token=" + token;
        String recipientName = (user.getFirstName() != null && !user.getFirstName().isBlank())
                ? user.getFirstName()
                : user.getUsername();

        String htmlContent = """
                <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 24px; color: #1f2937;">
                  <h2 style="color: #1B6A2E;">Bienvenue sur AgriLoc !</h2>
                  <p>Bonjour %s,</p>
                  <p>Merci pour votre inscription sur la plateforme AgriLoc. Voici votre code de vérification à 6 chiffres :</p>
                  <div style="margin: 20px 0; padding: 16px; background-color: #EDF7F0; border: 1px solid #BBF7D0; border-radius: 12px; text-align: center;">
                    <span style="font-size: 32px; font-weight: bold; letter-spacing: 8px; color: #1B6A2E; font-family: monospace;">%s</span>
                  </div>
                  <p>Vous pouvez également confirmer votre compte en cliquant sur le bouton ci-dessous :</p>
                  <p style="margin: 20px 0;">
                    <a href="%s" style="background-color: #1B6A2E; color: #ffffff; padding: 12px 24px; text-decoration: none; border-radius: 8px; font-weight: bold; display: inline-block;">
                      Vérifier mon adresse e-mail
                    </a>
                  </p>
                  <p style="font-size: 12px; color: #6b7280; margin-top: 24px;">
                    Ce code expirera dans 24 heures. Si vous n'êtes pas à l'origine de cette inscription, vous pouvez ignorer cet e-mail.
                  </p>
                </div>
                """.formatted(recipientName, code, verificationLink);

        String sender = resolveFromAddress();

        try {
            MimeMessage mimeMessage = mailSender.createMimeMessage();
            MimeMessageHelper helper = new MimeMessageHelper(mimeMessage, true, "UTF-8");
            helper.setFrom(sender);
            helper.setTo(user.getEmail());
            helper.setSubject(code != null && !code.isBlank()
                    ? "AgriLoc - Code de vérification : " + code
                    : "AgriLoc - Vérifiez votre adresse e-mail");
            helper.setText(htmlContent, true);
            mailSender.send(mimeMessage);
            log.info("E-mail de vérification envoyé à {} via {}:{}", user.getEmail(), mailHost, mailPort);
        } catch (MailException | MessagingException e) {
            log.error("Échec de l'envoi SMTP de l'e-mail de vérification à {} via {}:{} : {}",
                    user.getEmail(), mailHost, mailPort, e.getMessage(), e);
            throw new ResponseStatusException(
                    HttpStatus.BAD_GATEWAY,
                    "Impossible d'envoyer l'e-mail de vérification : " + e.getMessage());
        }
    }

    private void validateSmtpConfiguration() {
        if (isBlank(mailHost) || mailPort <= 0) {
            throw new ResponseStatusException(
                    HttpStatus.SERVICE_UNAVAILABLE,
                    "Configuration SMTP incomplète (MAIL_HOST ou MAIL_PORT manquant).");
        }
        if (smtpAuth && (isBlank(mailUsername) || isBlank(mailPassword))) {
            throw new ResponseStatusException(
                    HttpStatus.SERVICE_UNAVAILABLE,
                    "Configuration SMTP incomplète : identifiants MAIL_USERNAME / MAIL_PASSWORD manquants.");
        }
    }

    private String resolveFromAddress() {
        if (!isBlank(configuredFromAddress) && configuredFromAddress.contains("@")) {
            return configuredFromAddress.trim();
        }
        if (!isBlank(mailUsername) && mailUsername.contains("@")) {
            return mailUsername.trim();
        }
        return "noreply@agriloc.fr";
    }

    private boolean isBlank(String value) {
        return value == null || value.isBlank();
    }
}
