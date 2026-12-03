package com.agri.user;

import com.agri.user.entity.AgencyProfile;
import com.agri.user.entity.AgencyVerificationStatus;
import com.agri.user.entity.EmailVerificationToken;
import com.agri.user.entity.Role;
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
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;
import org.springframework.web.context.WebApplicationContext;

import java.util.Properties;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
class AgencyProfileIntegrationTest {

    @Autowired
    private WebApplicationContext context;

    @Autowired
    @Qualifier("springSecurityFilterChain")
    private Filter springSecurityFilterChain;

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private AgencyProfileRepository agencyProfileRepository;

    @Autowired
    private EmailVerificationTokenRepository tokenRepository;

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
    void agencyRegistration_persistsFullProfileWithPendingVerification() throws Exception {
        // 1. Rejet si companyName / businessSector manquants pour AGENCY
        String incompletePayload = """
                {
                  "username": "bad_agency",
                  "email": "admin@bad-agency.ma",
                  "firstName": "Salma",
                  "lastName": "Idrissi",
                  "password": "Password123!",
                  "role": "AGENCY"
                }
                """;
        mockMvc.perform(post("/api/users/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(incompletePayload))
                .andExpect(status().isBadRequest());

        // 2. Inscription AGENCY complète (même en tentant de forcer VERIFIED / emailVerified=true)
        String fullAgencyPayload = """
                {
                  "username": "souss_agro",
                  "email": "resp@souss-agro.ma",
                  "firstName": "Youssef",
                  "lastName": "Tazi",
                  "password": "Password123!",
                  "role": "AGENCY",
                  "emailVerified": true,
                  "agencyProfile": {
                    "companyName": "Souss Agro Location",
                    "businessSector": "Location de matériel d'irrigation et tracteurs",
                    "foundedYear": 2019,
                    "description": "Parc agricole moderne dans la région Souss-Massa.",
                    "logoUrl": "https://example.com/souss-logo.png",
                    "businessEmail": "contact@souss-agro.ma",
                    "businessPhone": "+212 5 28 22 33 44",
                    "address": "Km 7 Route de Taroudant",
                    "city": "Agadir",
                    "region": "Souss-Massa",
                    "website": "https://souss-agro.ma",
                    "ice": "002198745000088",
                    "taxId": "50129944",
                    "tradeRegister": "RC-99210-AGD",
                    "documents": [
                      {
                        "title": "Attestation ICE",
                        "documentType": "ICE",
                        "fileUrl": "https://example.com/docs/ice.pdf"
                      }
                    ],
                    "verificationStatus": "VERIFIED"
                  }
                }
                """;

        mockMvc.perform(post("/api/users/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(fullAgencyPayload))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.role").value("AGENCY"))
                .andExpect(jsonPath("$.emailVerified").value(false))
                .andExpect(jsonPath("$.agencyVerificationStatus").value("PENDING"))
                .andExpect(jsonPath("$.agencyProfile.companyName").value("Souss Agro Location"))
                .andExpect(jsonPath("$.agencyProfile.verificationStatus").value("PENDING"));

        User savedUser = userRepository.findByEmailIgnoreCase("resp@souss-agro.ma").orElseThrow();
        AgencyProfile savedProfile = agencyProfileRepository.findByUserId(savedUser.getId()).orElseThrow();
        assertThat(savedProfile.getCompanyName()).isEqualTo("Souss Agro Location");
        assertThat(savedProfile.getCity()).isEqualTo("Agadir");
        assertThat(savedProfile.getIce()).isEqualTo("002198745000088");
        assertThat(savedProfile.getDocuments()).hasSize(1);
        assertThat(savedProfile.getVerificationStatus()).isEqualTo(AgencyVerificationStatus.PENDING);

        // 3. La vérification de l'e-mail passe emailVerified=true mais laisse l'agence PENDING
        EmailVerificationToken evToken = tokenRepository.findTopByUserOrderByCreatedAtDesc(savedUser).orElseThrow();
        mockMvc.perform(get("/api/users/verify-email").param("token", evToken.getToken()))
                .andExpect(status().isOk());

        User verifiedUser = userRepository.findById(savedUser.getId()).orElseThrow();
        AgencyProfile profileAfterEmailVerify = agencyProfileRepository.findByUserId(savedUser.getId()).orElseThrow();
        assertThat(verifiedUser.isEmailVerified()).isTrue();
        assertThat(profileAfterEmailVerify.getVerificationStatus()).isEqualTo(AgencyVerificationStatus.PENDING);
    }

    @Test
    void agencyProfileLifecycle_enforcesVerificationSeparationAndPersistence() throws Exception {
        User agency = userRepository.save(User.builder()
                .username("atlas_agri")
                .email("contact@atlas-agri.ma")
                .firstName("Karim")
                .lastName("El Amrani")
                .role(Role.AGENCY)
                .password(passwordEncoder.encode("Password123!"))
                .emailVerified(true)
                .build());

        User otherUser = userRepository.save(User.builder()
                .username("fermier_other")
                .email("fermier@agriloc.ma")
                .firstName("Ali")
                .lastName("Bennani")
                .role(Role.USER)
                .password(passwordEncoder.encode("Password123!"))
                .emailVerified(true)
                .build());

        User admin = userRepository.save(User.builder()
                .username("admin_agri")
                .email("admin_test@agriloc.ma")
                .firstName("Admin")
                .lastName("AgriLoc")
                .role(Role.ADMIN)
                .password(passwordEncoder.encode("Password123!"))
                .emailVerified(true)
                .build());

        String agencyJwt = jwtUtil.generateToken(agency.getId(), agency.getUsername(), Role.AGENCY.name());
        String otherJwt = jwtUtil.generateToken(otherUser.getId(), otherUser.getUsername(), Role.USER.name());
        String adminJwt = jwtUtil.generateToken(admin.getId(), admin.getUsername(), Role.ADMIN.name());

        // 1. Même avec emailVerified=true, le statut professionnel initial de l'agence est PENDING
        mockMvc.perform(get("/api/users/" + agency.getId() + "/agency-profile")
                        .header("Authorization", "Bearer " + agencyJwt))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.verificationStatus").value(AgencyVerificationStatus.PENDING.name()));

        // 2. Un autre utilisateur ne peut pas consulter ni modifier le profil privé d'une agence
        mockMvc.perform(get("/api/users/" + agency.getId() + "/agency-profile")
                        .header("Authorization", "Bearer " + otherJwt))
                .andExpect(status().isForbidden());

        // 3. L'agence sauvegarde son profil complet mais ne peut pas forcer verificationStatus=VERIFIED
        String updatePayload = """
                {
                  "companyName": "Atlas Agri Équipements SARL",
                  "logoUrl": "https://example.com/logo.png",
                  "description": "Location de tracteurs et moissonneuses-batteuses haute puissance.",
                  "businessSector": "Location de matériel agricole lourd",
                  "foundedYear": 2016,
                  "address": "Zone Industrielle Lot 14, Route de Meknès",
                  "city": "Fès",
                  "region": "Fès-Meknès",
                  "businessPhone": "+212 5 35 60 10 20",
                  "businessEmail": "pro@atlas-agri.ma",
                  "website": "https://atlas-agri.ma",
                  "ice": "001524896000045",
                  "taxId": "40291833",
                  "tradeRegister": "RC-45821-FES",
                  "documents": [
                    {
                      "title": "Extrait Registre de Commerce",
                      "documentType": "RC",
                      "fileUrl": "https://example.com/docs/rc-45821.pdf"
                    }
                  ],
                  "verificationStatus": "VERIFIED"
                }
                """;

        mockMvc.perform(put("/api/users/" + agency.getId() + "/agency-profile")
                        .header("Authorization", "Bearer " + agencyJwt)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(updatePayload))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.companyName").value("Atlas Agri Équipements SARL"))
                .andExpect(jsonPath("$.city").value("Fès"))
                .andExpect(jsonPath("$.ice").value("001524896000045"))
                .andExpect(jsonPath("$.documents[0].title").value("Extrait Registre de Commerce"))
                .andExpect(jsonPath("$.verificationStatus").value("PENDING"));

        // 4. L'agence ne peut pas appeler l'endpoint ADMIN de vérification
        mockMvc.perform(put("/api/users/" + agency.getId() + "/agency-profile/verification")
                        .header("Authorization", "Bearer " + agencyJwt)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"status\":\"VERIFIED\"}"))
                .andExpect(status().isForbidden());

        // 5. L'ADMIN valide professionnellement l'agence
        mockMvc.perform(put("/api/users/" + agency.getId() + "/agency-profile/verification")
                        .header("Authorization", "Bearer " + adminJwt)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"status\":\"VERIFIED\",\"notes\":\"Dossier administratif complet\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.verificationStatus").value("VERIFIED"))
                .andExpect(jsonPath("$.verificationNotes").value("Dossier administratif complet"))
                .andExpect(jsonPath("$.verifiedAt").isNotEmpty());

        // 6. GET /api/users/me reflète immédiatement le statut VERIFIED sans reconnexion
        mockMvc.perform(get("/api/users/me")
                        .header("Authorization", "Bearer " + agencyJwt))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.id").value(agency.getId()))
                .andExpect(jsonPath("$.role").value("AGENCY"))
                .andExpect(jsonPath("$.agencyVerificationStatus").value("VERIFIED"));

        // 7. GET /api/users/me refuse un accès sans token ou avec un admin-gate token
        mockMvc.perform(get("/api/users/me"))
                .andExpect(status().isUnauthorized());
        mockMvc.perform(get("/api/users/me")
                        .header("Authorization", "Bearer " + jwtUtil.generateAdminGateToken()))
                .andExpect(status().isUnauthorized());

        // 8. Un utilisateur standard USER ne peut pas modifier le statut professionnel
        mockMvc.perform(put("/api/users/" + agency.getId() + "/agency-profile/verification")
                        .header("Authorization", "Bearer " + otherJwt)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"status\":\"SUSPENDED\"}"))
                .andExpect(status().isForbidden());

        // 9. L'ADMIN suspend l'agence -> /api/users/me reflète immédiatement SUSPENDED
        mockMvc.perform(put("/api/users/" + agency.getId() + "/agency-profile/verification")
                        .header("Authorization", "Bearer " + adminJwt)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"status\":\"SUSPENDED\",\"notes\":\"Document expiré\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.verificationStatus").value("SUSPENDED"));

        mockMvc.perform(get("/api/users/me")
                        .header("Authorization", "Bearer " + agencyJwt))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.agencyVerificationStatus").value("SUSPENDED"));
    }
}
