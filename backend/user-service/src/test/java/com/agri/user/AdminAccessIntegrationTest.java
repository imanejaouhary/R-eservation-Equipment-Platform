package com.agri.user;

import com.agri.user.entity.Role;
import com.agri.user.entity.User;
import com.agri.user.repository.AgencyProfileRepository;
import com.agri.user.repository.EmailVerificationTokenRepository;
import com.agri.user.repository.UserRepository;
import com.agri.user.service.AdminAccessService;
import com.agri.user.util.JwtUtil;
import jakarta.servlet.Filter;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.context.TestPropertySource;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;
import org.springframework.web.context.WebApplicationContext;
import org.springframework.web.server.ResponseStatusException;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@TestPropertySource(properties = {
        "app.admin.access-code=Test-Env-Admin-Secret-2026",
        "app.admin.max-attempts=5",
        "app.admin.lockout-minutes=15"
})
class AdminAccessIntegrationTest {

    private static final String TEST_ACCESS_CODE = "Test-Env-Admin-Secret-2026";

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
    private AdminAccessService adminAccessService;

    @Autowired
    private JwtUtil jwtUtil;

    @MockitoBean
    private JavaMailSender javaMailSender;

    private MockMvc mockMvc;

    private User regularUser;
    private User agencyUser;
    private User adminUser;

    @BeforeEach
    void setUp() {
        mockMvc = MockMvcBuilders.webAppContextSetup(context)
                .addFilters(springSecurityFilterChain)
                .build();

        adminAccessService.resetRateLimits();
        agencyProfileRepository.deleteAll();
        tokenRepository.deleteAll();
        userRepository.deleteAll();

        regularUser = userRepository.save(User.builder()
                .username("membre_test")
                .email("membre@agriloc.fr")
                .firstName("Jean")
                .lastName("Membre")
                .role(Role.USER)
                .password(passwordEncoder.encode("UserPass123!"))
                .emailVerified(true)
                .build());

        agencyUser = userRepository.save(User.builder()
                .username("agence_test")
                .email("agence@agriloc.fr")
                .firstName("Sara")
                .lastName("Agence")
                .role(Role.AGENCY)
                .password(passwordEncoder.encode("AgencyPass123!"))
                .emailVerified(true)
                .build());

        adminUser = userRepository.save(User.builder()
                .username("admin_test")
                .email("admin@agriloc.fr")
                .firstName("Super")
                .lastName("Admin")
                .role(Role.ADMIN)
                .password(passwordEncoder.encode("AdminPass123!"))
                .emailVerified(true)
                .build());
    }

    @Test
    void verifyAccessCode_rejectsInvalidCode_andRateLimitsRepeatedAttempts() throws Exception {
        for (int attempt = 1; attempt <= 4; attempt++) {
            mockMvc.perform(post("/api/users/admin/verify-access-code")
                            .contentType(MediaType.APPLICATION_JSON)
                            .content("{\"accessCode\":\"wrong-code-" + attempt + "\"}"))
                    .andExpect(status().isForbidden())
                    .andExpect(jsonPath("$.message").value(org.hamcrest.Matchers.containsString("Code d'accès administrateur invalide")));
        }

        // 5th failed attempt triggers lockout (429 Too Many Requests)
        mockMvc.perform(post("/api/users/admin/verify-access-code")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"accessCode\":\"wrong-code-5\"}"))
                .andExpect(status().isTooManyRequests())
                .andExpect(header().exists("Retry-After"))
                .andExpect(jsonPath("$.retryAfterSeconds").isNumber());

        // Even the correct code is blocked during lockout
        mockMvc.perform(post("/api/users/admin/verify-access-code")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"accessCode\":\"" + TEST_ACCESS_CODE + "\"}"))
                .andExpect(status().isTooManyRequests());
    }

    @Test
    void adminGateToken_cannotAuthenticateProtectedEndpoints_andAdminLoginRequiresAdminRole() throws Exception {
        // 1. Verify valid code -> obtain adminGateToken
        MvcResult gateResult = mockMvc.perform(post("/api/users/admin/verify-access-code")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"accessCode\":\"" + TEST_ACCESS_CODE + "\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.valid").value(true))
                .andExpect(jsonPath("$.adminGateToken").isNotEmpty())
                .andReturn();

        String gateJson = gateResult.getResponse().getContentAsString();
        String gateToken = gateJson.split("\"adminGateToken\":\"")[1].split("\"")[0];

        // 2. Gate token alone NEVER acts as a user/admin JWT
        mockMvc.perform(get("/api/users/admin/session")
                        .header("Authorization", "Bearer " + gateToken))
                .andExpect(status().isUnauthorized());

        mockMvc.perform(get("/api/users")
                        .header("Authorization", "Bearer " + gateToken))
                .andExpect(status().isUnauthorized());

        // 3. USER cannot sign in through /api/users/admin/login even with valid secret code + credentials
        mockMvc.perform(post("/api/users/admin/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"username\":\"membre@agriloc.fr\",\"password\":\"UserPass123!\",\"adminGateToken\":\"" + gateToken + "\"}"))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.message").value("Accès refusé : privilèges administrateur requis."));

        // 4. AGENCY cannot sign in through /api/users/admin/login even with valid secret code + credentials
        mockMvc.perform(post("/api/users/admin/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"username\":\"agence@agriloc.fr\",\"password\":\"AgencyPass123!\",\"adminGateToken\":\"" + gateToken + "\"}"))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.message").value("Accès refusé : privilèges administrateur requis."));

        // 5. ADMIN without gate token is rejected
        mockMvc.perform(post("/api/users/admin/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"username\":\"admin@agriloc.fr\",\"password\":\"AdminPass123!\",\"adminGateToken\":\"invalid-gate-token\"}"))
                .andExpect(status().isForbidden());

        // 6. ADMIN with valid gate token & credentials succeeds
        MvcResult adminLoginResult = mockMvc.perform(post("/api/users/admin/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"username\":\"admin@agriloc.fr\",\"password\":\"AdminPass123!\",\"adminGateToken\":\"" + gateToken + "\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.token").isNotEmpty())
                .andExpect(jsonPath("$.user.role").value("ADMIN"))
                .andReturn();

        String adminJwt = adminLoginResult.getResponse().getContentAsString().split("\"token\":\"")[1].split("\"")[0];

        // 7. ADMIN JWT accesses protected admin endpoints
        mockMvc.perform(get("/api/users/admin/session")
                        .header("Authorization", "Bearer " + adminJwt))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.authenticated").value(true))
                .andExpect(jsonPath("$.role").value("ADMIN"));

        mockMvc.perform(get("/api/users")
                        .header("Authorization", "Bearer " + adminJwt))
                .andExpect(status().isOk());

        // 8. Consumed gate token cannot be replayed
        mockMvc.perform(post("/api/users/admin/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"username\":\"admin@agriloc.fr\",\"password\":\"AdminPass123!\",\"adminGateToken\":\"" + gateToken + "\"}"))
                .andExpect(status().isForbidden());
    }

    @Test
    void allThreeRoles_authorizationMatrixIsEnforced_andStandardLoginStillWorks() throws Exception {
        // Standard login works for USER and AGENCY
        MvcResult userLogin = mockMvc.perform(post("/api/users/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"username\":\"membre@agriloc.fr\",\"password\":\"UserPass123!\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.user.role").value("USER"))
                .andReturn();
        String userJwt = userLogin.getResponse().getContentAsString().split("\"token\":\"")[1].split("\"")[0];

        MvcResult agencyLogin = mockMvc.perform(post("/api/users/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"username\":\"agence@agriloc.fr\",\"password\":\"AgencyPass123!\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.user.role").value("AGENCY"))
                .andReturn();
        String agencyJwt = agencyLogin.getResponse().getContentAsString().split("\"token\":\"")[1].split("\"")[0];

        // USER & AGENCY are strictly forbidden from every ADMIN endpoint
        for (String nonAdminJwt : new String[]{userJwt, agencyJwt}) {
            mockMvc.perform(get("/api/users/admin/session")
                            .header("Authorization", "Bearer " + nonAdminJwt))
                    .andExpect(status().isForbidden());

            mockMvc.perform(get("/api/users")
                            .header("Authorization", "Bearer " + nonAdminJwt))
                    .andExpect(status().isForbidden());

            mockMvc.perform(put("/api/users/" + regularUser.getId() + "/role")
                            .header("Authorization", "Bearer " + nonAdminJwt)
                            .contentType(MediaType.APPLICATION_JSON)
                            .content("{\"role\":\"ADMIN\"}"))
                    .andExpect(status().isForbidden());

            mockMvc.perform(delete("/api/users/" + regularUser.getId())
                            .header("Authorization", "Bearer " + nonAdminJwt))
                    .andExpect(status().isForbidden());
        }

        // Unauthenticated requests are rejected (401)
        mockMvc.perform(get("/api/users/admin/session"))
                .andExpect(status().isUnauthorized());
        mockMvc.perform(get("/api/users"))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void unconfiguredAdminAccessCode_failsClosedWithoutHardcodedFallback() {
        AdminAccessService unconfigured = new AdminAccessService(jwtUtil, "", 5, 15);
        assertThatThrownBy(() -> unconfigured.verifyAccessCode("admin", "127.0.0.1"))
                .isInstanceOf(ResponseStatusException.class)
                .satisfies(ex -> assertThat(((ResponseStatusException) ex).getStatusCode().value()).isEqualTo(503));
    }
}
