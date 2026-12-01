package com.agri.user;

import com.agri.user.entity.EmailVerificationToken;
import com.agri.user.entity.User;
import com.agri.user.repository.AgencyProfileRepository;
import com.agri.user.repository.EmailVerificationTokenRepository;
import com.agri.user.repository.UserRepository;
import com.agri.user.util.JwtUtil;
import jakarta.mail.Session;
import jakarta.mail.internet.MimeMessage;
import jakarta.servlet.Filter;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.mail.MailSendException;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;
import org.springframework.web.context.WebApplicationContext;

import java.time.LocalDateTime;
import java.util.Properties;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.atLeastOnce;
import static org.mockito.Mockito.doThrow;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
class EmailVerificationIntegrationTest {

    @Autowired
    private WebApplicationContext context;

    @Autowired
    @Qualifier("springSecurityFilterChain")
    private Filter springSecurityFilterChain;

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private EmailVerificationTokenRepository tokenRepository;

    @Autowired
    private AgencyProfileRepository agencyProfileRepository;

    @Autowired
    private PasswordEncoder passwordEncoder;

    @Autowired
    private JwtUtil jwtUtil;

    @MockitoBean
    private JavaMailSender javaMailSender;

    private MockMvc mockMvc;

    @BeforeEach
    void setUp() {
        mockMvc = MockMvcBuilders.webAppContextSetup(context)
                .addFilters(springSecurityFilterChain)
                .build();
        agencyProfileRepository.deleteAll();
        tokenRepository.deleteAll();
        userRepository.deleteAll();
        when(javaMailSender.createMimeMessage())
                .thenAnswer(inv -> new MimeMessage(Session.getInstance(new Properties())));
    }

    @Test
    void fullEmailVerificationLifecycle_worksAsRequired() throws Exception {
        // 1. Inscription avec email valide (tente même de forcer emailVerified=true)
        String registerPayload = """
                {
                  "username": "fermier1",
                  "email": "fermier1@agriloc.fr",
                  "firstName": "Jean",
                  "lastName": "Dupont",
                  "password": "Password123!",
                  "role": "USER",
                  "emailVerified": true
                }
                """;

        mockMvc.perform(post("/api/users/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(registerPayload))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.username").value("fermier1"))
                .andExpect(jsonPath("$.emailVerified").value(false))
                .andExpect(jsonPath("$.verified").value(false));

        User savedUser = userRepository.findByEmailIgnoreCase("fermier1@agriloc.fr").orElseThrow();
        assertThat(savedUser.isEmailVerified()).isFalse();
        assertThat(passwordEncoder.matches("Password123!", savedUser.getPassword())).isTrue();

        EmailVerificationToken tokenEntity = tokenRepository.findTopByUserOrderByCreatedAtDesc(savedUser).orElseThrow();
        assertThat(tokenEntity.isUsed()).isFalse();
        assertThat(tokenEntity.getExpiryDate()).isAfter(LocalDateTime.now());

        ArgumentCaptor<MimeMessage> mailCaptor = ArgumentCaptor.forClass(MimeMessage.class);
        verify(javaMailSender, atLeastOnce()).send(mailCaptor.capture());
        assertThat(mailCaptor.getValue().getSubject()).contains("Vérifiez votre adresse e-mail");

        // 2. Connexion avant vérification : refusée (403 + message explicite) sur /api/users/login et /api/auth/login
        String loginPayload = """
                {
                  "username": "fermier1@agriloc.fr",
                  "password": "Password123!"
                }
                """;

        mockMvc.perform(post("/api/users/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(loginPayload))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.message").value("Veuillez vérifier votre adresse email avant de vous connecter."));

        mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(loginPayload))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.message").value("Veuillez vérifier votre adresse email avant de vous connecter."));

        // Tentative de mise à jour du profil sans JWT (compte non vérifié) refusée
        mockMvc.perform(put("/api/users/" + savedUser.getId())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(registerPayload))
                .andExpect(status().isUnauthorized());

        // Accès espace protégé sans token refusé
        mockMvc.perform(get("/api/users/" + savedUser.getId()))
                .andExpect(status().isUnauthorized());

        // 3. Vérification avec lien valide : réussie
        mockMvc.perform(get("/api/users/verify-email")
                        .param("token", tokenEntity.getToken()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.message").value("Email vérifié avec succès."));

        User verifiedUser = userRepository.findById(savedUser.getId()).orElseThrow();
        assertThat(verifiedUser.isEmailVerified()).isTrue();

        // 4. Réutilisation d'un token déjà utilisé : refusée (410 Gone)
        mockMvc.perform(get("/api/users/verify-email")
                        .param("token", tokenEntity.getToken()))
                .andExpect(status().isGone())
                .andExpect(jsonPath("$.message").value("Token déjà utilisé."));

        // 5. Connexion après vérification : autorisée + accès JWT autorisé
        MvcResult loginResult = mockMvc.perform(post("/api/users/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(loginPayload))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.token").isNotEmpty())
                .andExpect(jsonPath("$.user.emailVerified").value(true))
                .andReturn();

        String body = loginResult.getResponse().getContentAsString();
        String jwt = body.split("\"token\":\"")[1].split("\"")[0];

        mockMvc.perform(get("/api/users/" + savedUser.getId())
                        .header("Authorization", "Bearer " + jwt))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.emailVerified").value(true));
    }

    @Test
    void invalidAndExpiredTokens_areRejected() throws Exception {
        // Token inexistant -> 404
        mockMvc.perform(get("/api/users/verify-email")
                        .param("token", "token-invalide-xyz"))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.message").value("Token invalide ou expiré."));

        // Token expiré -> 410
        User user = userRepository.save(User.builder()
                .username("expireduser")
                .email("expired@agriloc.fr")
                .firstName("Paul")
                .lastName("Martin")
                .role(com.agri.user.entity.Role.USER)
                .password(passwordEncoder.encode("Password123!"))
                .emailVerified(false)
                .build());

        EmailVerificationToken expiredToken = tokenRepository.save(EmailVerificationToken.builder()
                .token("expired-token-123")
                .user(user)
                .createdAt(LocalDateTime.now().minusHours(48))
                .expiryDate(LocalDateTime.now().minusHours(1))
                .used(false)
                .build());

        mockMvc.perform(get("/api/users/verify-email")
                        .param("token", expiredToken.getToken()))
                .andExpect(status().isGone())
                .andExpect(jsonPath("$.message").value("Token expiré."));
    }

    @Test
    void resendVerification_rateLimitsThenInvalidatesOldToken_andAcceptsNewToken() throws Exception {
        User user = userRepository.save(User.builder()
                .username("fermier2")
                .email("fermier2@agriloc.fr")
                .firstName("Claire")
                .lastName("Bernard")
                .role(com.agri.user.entity.Role.AGENCY)
                .password(passwordEncoder.encode("Password123!"))
                .emailVerified(false)
                .build());

        EmailVerificationToken oldToken = tokenRepository.save(EmailVerificationToken.builder()
                .token("old-token-fermier2")
                .user(user)
                .createdAt(LocalDateTime.now().minusMinutes(5))
                .expiryDate(LocalDateTime.now().plusHours(24))
                .used(false)
                .build());

        // Renvoi autorisé après la fenêtre de 60s -> invalide l'ancien token
        mockMvc.perform(post("/api/users/resend-verification")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"email\":\"fermier2@agriloc.fr\"}"))
                .andExpect(status().isOk());

        // Renvoi immédiat bloqué par l'anti-spam (429)
        mockMvc.perform(post("/api/users/resend-verification")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"email\":\"fermier2@agriloc.fr\"}"))
                .andExpect(status().isTooManyRequests());

        EmailVerificationToken newToken = tokenRepository.findTopByUserOrderByCreatedAtDesc(user).orElseThrow();
        assertThat(newToken.getToken()).isNotEqualTo(oldToken.getToken());

        // Ancien token invalidé
        mockMvc.perform(get("/api/users/verify-email")
                        .param("token", oldToken.getToken()))
                .andExpect(status().isGone())
                .andExpect(jsonPath("$.message").value("Token déjà utilisé."));

        // Nouveau token valide
        mockMvc.perform(get("/api/users/verify-email")
                        .param("token", newToken.getToken()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.message").value("Email vérifié avec succès."));
    }

    @Test
    void smtpFailureOnRegistration_isNotSwallowed_andRollsBackUser() throws Exception {
        doThrow(new MailSendException("SMTP auth failed"))
                .when(javaMailSender).send(any(MimeMessage.class));

        String registerPayload = """
                {
                  "username": "fermier_smtp_err",
                  "email": "fermier_err@agriloc.fr",
                  "firstName": "Luc",
                  "lastName": "Moreau",
                  "password": "Password123!",
                  "role": "USER"
                }
                """;

        mockMvc.perform(post("/api/users/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(registerPayload))
                .andExpect(status().isBadGateway())
                .andExpect(jsonPath("$.message").value(org.hamcrest.Matchers.containsString("Impossible d'envoyer l'e-mail de vérification")));

        assertThat(userRepository.findByEmailIgnoreCase("fermier_err@agriloc.fr")).isEmpty();
    }

    @Test
    void existingJwtForUnverifiedUser_isRejectedOnProtectedRoutes() throws Exception {
        User unverifiedUser = userRepository.save(User.builder()
                .username("legacy_unverified")
                .email("legacy@agriloc.fr")
                .firstName("Marc")
                .lastName("Petit")
                .role(com.agri.user.entity.Role.USER)
                .password(passwordEncoder.encode("Password123!"))
                .emailVerified(false)
                .build());

        String legacyJwt = jwtUtil.generateToken(
                unverifiedUser.getId(),
                unverifiedUser.getUsername(),
                unverifiedUser.getRole().name());

        mockMvc.perform(get("/api/users/" + unverifiedUser.getId())
                        .header("Authorization", "Bearer " + legacyJwt))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.message").value("Veuillez vérifier votre adresse email avant de vous connecter."));
    }
}
