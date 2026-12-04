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
                <!DOCTYPE html>
                <html lang="fr">
                <head>
                  <meta charset="UTF-8" />
                  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
                  <title>Vérification AgriLoc</title>
                </head>
                <body style="margin: 0; padding: 0; background-color: #F6F7F2; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; color: #111827;">
                  <table role="presentation" width="100%%" cellspacing="0" cellpadding="0" style="background-color: #F6F7F2; padding: 32px 16px;">
                    <tr>
                      <td align="center">
                        <table role="presentation" width="100%%" cellspacing="0" cellpadding="0" style="max-width: 560px; background-color: #FFFFFF; border-radius: 18px; border: 1px solid #E5E7EB; overflow: hidden; box-shadow: 0 4px 20px rgba(0,0,0,0.04);">
                          <!-- Header Banner -->
                          <tr>
                            <td style="background-color: #1B6B3A; background: linear-gradient(135deg, #1F6F3D 0%%, #144726 100%%); padding: 28px 32px; text-align: left;">
                              <table role="presentation" width="100%%" cellspacing="0" cellpadding="0">
                                <tr>
                                  <td>
                                    <span style="display: inline-block; background-color: rgba(255,255,255,0.14); color: #FDE68A; font-size: 11px; font-weight: 700; letter-spacing: 1.2px; text-transform: uppercase; padding: 5px 12px; border-radius: 999px; border: 1px solid rgba(255,255,255,0.18);">
                                      Vérification de compte
                                    </span>
                                    <h1 style="margin: 14px 0 4px 0; color: #FFFFFF; font-size: 26px; font-weight: 800; letter-spacing: -0.4px;">
                                      AgriLoc
                                    </h1>
                                    <p style="margin: 0; color: #D1FAE5; font-size: 13px;">
                                      Plateforme de location de matériel agricole
                                    </p>
                                  </td>
                                </tr>
                              </table>
                            </td>
                          </tr>

                          <!-- Body -->
                          <tr>
                            <td style="padding: 32px;">
                              <p style="margin: 0 0 12px 0; font-size: 16px; font-weight: 700; color: #111827;">
                                Bonjour %s 👋
                              </p>
                              <p style="margin: 0 0 24px 0; font-size: 14px; line-height: 1.6; color: #4B5563;">
                                Merci de rejoindre <strong style="color: #1B6B3A;">AgriLoc</strong> ! Pour activer votre compte et accéder à la plateforme, saisissez le code de vérification ci-dessous :
                              </p>

                              <!-- OTP Code Box -->
                              <div style="background-color: #EDF7F0; border: 1.5px dashed #1B6B3A; border-radius: 14px; padding: 22px 16px; text-align: center; margin-bottom: 24px;">
                                <div style="font-size: 11px; font-weight: 700; letter-spacing: 1.5px; text-transform: uppercase; color: #15803D; margin-bottom: 10px;">
                                  Votre code à 6 chiffres
                                </div>
                                <div style="font-family: 'Courier New', Courier, monospace; font-size: 36px; font-weight: 800; letter-spacing: 10px; color: #14532D; line-height: 1.1;">
                                  %s
                                </div>
                              </div>

                              <!-- CTA Button -->
                              <table role="presentation" width="100%%" cellspacing="0" cellpadding="0" style="margin-bottom: 24px;">
                                <tr>
                                  <td align="center">
                                    <a href="%s" style="display: inline-block; background-color: #1B6B3A; color: #FFFFFF; font-size: 14px; font-weight: 700; text-decoration: none; padding: 13px 28px; border-radius: 10px;">
                                      Vérifier automatiquement en 1 clic →
                                    </a>
                                  </td>
                                </tr>
                              </table>

                              <!-- Security Note -->
                              <div style="background-color: #FDF8EC; border: 1px solid #F3E3BD; border-radius: 12px; padding: 14px 16px; font-size: 12px; line-height: 1.5; color: #78350F;">
                                ⏳ Ce code est valable pendant <strong>24 heures</strong>. Ne le partagez avec personne. Si vous n'êtes pas à l'origine de cette inscription, ignorez simplement cet e-mail.
                              </div>
                            </td>
                          </tr>

                          <!-- Footer -->
                          <tr>
                            <td style="background-color: #F9FAFB; border-top: 1px solid #E5E7EB; padding: 18px 32px; text-align: center;">
                              <p style="margin: 0 0 6px 0; font-size: 12px; color: #6B7280;">
                                © 2025 <strong>AgriLoc</strong> · Machinery sharing for farmers
                              </p>
                              <p style="margin: 0; font-size: 11px; color: #9CA3AF; word-break: break-all;">
                                Lien direct : <a href="%s" style="color: #1B6B3A; text-decoration: underline;">%s</a>
                              </p>
                            </td>
                          </tr>
                        </table>
                      </td>
                    </tr>
                  </table>
                </body>
                </html>
                """.formatted(recipientName, code, verificationLink, verificationLink, verificationLink);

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
