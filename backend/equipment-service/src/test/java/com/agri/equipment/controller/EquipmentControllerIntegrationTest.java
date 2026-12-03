package com.agri.equipment.controller;

import com.agri.equipment.client.UserVerificationClient;
import com.agri.equipment.dto.VerifiedUserDTO;
import com.agri.equipment.exception.UnauthorizedEquipmentAccessException;
import com.agri.equipment.exception.UserVerificationUnavailableException;
import com.agri.equipment.repository.EquipmentRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;
import org.springframework.web.context.WebApplicationContext;

import static org.hamcrest.Matchers.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.doReturn;
import static org.mockito.Mockito.doThrow;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@SpringBootTest
@ActiveProfiles("test")
class EquipmentControllerIntegrationTest {

    private static final String VERIFIED_TOKEN = "Bearer verified-agency-10";

    @Autowired
    private WebApplicationContext context;

    @Autowired
    private EquipmentRepository equipmentRepository;

    @MockitoBean
    private UserVerificationClient userVerificationClient;

    private MockMvc mockMvc;

    @BeforeEach
    void setUp() {
        mockMvc = MockMvcBuilders.webAppContextSetup(context).build();
        equipmentRepository.deleteAll();

        doThrow(new UnauthorizedEquipmentAccessException("Please sign in to manage equipment."))
                .when(userVerificationClient).fetchAuthenticatedUser(null);
        doReturn(VerifiedUserDTO.builder()
                .id(10L)
                .username("verified_agency")
                .role("AGENCY")
                .emailVerified(true)
                .agencyVerificationStatus("VERIFIED")
                .build())
                .when(userVerificationClient).fetchAuthenticatedUser(VERIFIED_TOKEN);
    }

    @Test
    void fullCrudAndFeignContractFlow() throws Exception {
        String createPayload = """
                {
                  "name": "Tracteur Massey Ferguson",
                  "description": "Tracteur 150ch",
                  "category": "TRACTOR",
                  "pricePerDay": 300.50,
                  "isAvailable": true,
                  "status": "OPERATIONAL",
                  "ownerId": 10,
                  "location": "Meknes",
                  "imageUrl": "https://example.com/tractor.jpg",
                  "horsePower": 150,
                  "year": 2022,
                  "instantBook": true
                }
                """;

        MvcResult postResult = mockMvc.perform(post("/api/equipments")
                        .header("Authorization", VERIFIED_TOKEN)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(createPayload))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.id").isNumber())
                .andExpect(jsonPath("$.name").value("Tracteur Massey Ferguson"))
                .andExpect(jsonPath("$.category").value("TRACTOR"))
                .andExpect(jsonPath("$.status").value("OPERATIONAL"))
                .andExpect(jsonPath("$.pricePerDay").value(300.50))
                .andExpect(jsonPath("$.isAvailable").value(true))
                .andExpect(jsonPath("$.ownerId").value(10))
                .andExpect(jsonPath("$.horsePower").value(150))
                .andExpect(jsonPath("$.year").value(2022))
                .andExpect(jsonPath("$.instantBook").value(true))
                .andExpect(jsonPath("$.createdAt").isNotEmpty())
                .andReturn();

        String body = postResult.getResponse().getContentAsString();
        String id = body.replaceAll(".*\"id\":(\\d+).*", "$1");

        // GET by ID (Feign contract check)
        mockMvc.perform(get("/api/equipments/" + id))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.id").value(Long.parseLong(id)))
                .andExpect(jsonPath("$.pricePerDay").value(300.50))
                .andExpect(jsonPath("$.isAvailable").value(true))
                .andExpect(jsonPath("$.category").value("TRACTOR"))
                .andExpect(jsonPath("$.status").value("OPERATIONAL"))
                .andExpect(jsonPath("$.horsePower").value(150))
                .andExpect(jsonPath("$.year").value(2022))
                .andExpect(jsonPath("$.instantBook").value(true));

        // PATCH availability -> false
        mockMvc.perform(patch("/api/equipments/" + id + "/availability")
                        .header("Authorization", VERIFIED_TOKEN)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"isAvailable\": false}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.isAvailable").value(false));

        // PUT -> status MAINTENANCE forces isAvailable=false even if true sent
        String updatePayload = """
                {
                  "name": "Tracteur Massey Ferguson",
                  "category": "TRACTOR",
                  "pricePerDay": 320.00,
                  "isAvailable": true,
                  "status": "MAINTENANCE"
                }
                """;
        mockMvc.perform(put("/api/equipments/" + id)
                        .header("Authorization", VERIFIED_TOKEN)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(updatePayload))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("MAINTENANCE"))
                .andExpect(jsonPath("$.isAvailable").value(false))
                .andExpect(jsonPath("$.location").value("Meknes"))
                .andExpect(jsonPath("$.ownerId").value(10))
                .andExpect(jsonPath("$.horsePower").value(150))
                .andExpect(jsonPath("$.year").value(2022))
                .andExpect(jsonPath("$.instantBook").value(true));

        // PATCH availability -> true while MAINTENANCE must fail with 400
        mockMvc.perform(patch("/api/equipments/" + id + "/availability")
                        .header("Authorization", VERIFIED_TOKEN)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"isAvailable\": true}"))
                .andExpect(status().isBadRequest());

        // GET search & filters with pagination (including location filter)
        mockMvc.perform(get("/api/equipments")
                        .param("search", "Massey")
                        .param("category", "TRACTOR")
                        .param("status", "MAINTENANCE")
                        .param("location", "mekn")
                        .param("page", "0")
                        .param("size", "5"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.content", hasSize(1)))
                .andExpect(jsonPath("$.totalElements").value(1));

        // GET with non-matching location must return 0 results
        mockMvc.perform(get("/api/equipments")
                        .param("location", "Rabat"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.content", hasSize(0)))
                .andExpect(jsonPath("$.totalElements").value(0));

        // PUT with empty string explicitly clears optional text fields
        String clearTextPayload = """
                {
                  "name": "Tracteur Massey Ferguson",
                  "category": "TRACTOR",
                  "pricePerDay": 320.00,
                  "location": "",
                  "description": ""
                }
                """;
        mockMvc.perform(put("/api/equipments/" + id)
                        .header("Authorization", VERIFIED_TOKEN)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(clearTextPayload))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.location").value(nullValue()))
                .andExpect(jsonPath("$.description").value(nullValue()));

        // DELETE -> 204 then GET -> 404
        mockMvc.perform(delete("/api/equipments/" + id)
                        .header("Authorization", VERIFIED_TOKEN))
                .andExpect(status().isNoContent());

        mockMvc.perform(get("/api/equipments/" + id))
                .andExpect(status().isNotFound());
    }

    @Test
    void createEquipment_returns400_whenValidationFails() throws Exception {
        String invalidPayload = """
                {
                  "name": "",
                  "pricePerDay": -10
                }
                """;

        mockMvc.perform(post("/api/equipments")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(invalidPayload))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.details.name").isNotEmpty())
                .andExpect(jsonPath("$.details.category").isNotEmpty())
                .andExpect(jsonPath("$.details.pricePerDay").isNotEmpty());
    }

    @Test
    void createEquipment_returns400_whenHorsePowerOrYearInvalid() throws Exception {
        String invalidAttributesPayload = """
                {
                  "name": "Tracteur Fendt",
                  "category": "TRACTOR",
                  "pricePerDay": 200.00,
                  "horsePower": -50,
                  "year": 1850
                }
                """;

        mockMvc.perform(post("/api/equipments")
                        .header("Authorization", VERIFIED_TOKEN)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(invalidAttributesPayload))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.details.horsePower").isNotEmpty())
                .andExpect(jsonPath("$.details.year").isNotEmpty());
    }

    @Test
    void agencyVerificationAndOwnershipRulesAreEnforced() throws Exception {
        String payload = """
                {
                  "name": "Tracteur Test",
                  "category": "TRACTOR",
                  "pricePerDay": 220.00
                }
                """;

        // 1. Missing token -> 401
        mockMvc.perform(post("/api/equipments")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(payload))
                .andExpect(status().isUnauthorized());

        // 2. Invalid / refresh token -> 401
        doThrow(new UnauthorizedEquipmentAccessException("Your session has expired or is invalid. Please sign in again."))
                .when(userVerificationClient).fetchAuthenticatedUser("Bearer bad-or-refresh-token");
        mockMvc.perform(post("/api/equipments")
                        .header("Authorization", "Bearer bad-or-refresh-token")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(payload))
                .andExpect(status().isUnauthorized());

        // 3. Standard USER -> 403
        doReturn(VerifiedUserDTO.builder()
                .id(2L).role("USER").emailVerified(true).build())
                .when(userVerificationClient).fetchAuthenticatedUser("Bearer user-token");
        mockMvc.perform(post("/api/equipments")
                        .header("Authorization", "Bearer user-token")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(payload))
                .andExpect(status().isForbidden());

        // 4. PENDING agency -> 403 (even if spoofing verified ownerId in body)
        String pendingToken = "Bearer agency-20-token";
        doReturn(VerifiedUserDTO.builder()
                .id(20L).role("AGENCY").emailVerified(true).agencyVerificationStatus("PENDING").build())
                .when(userVerificationClient).fetchAuthenticatedUser(pendingToken);
        String spoofPayload = """
                {
                  "name": "Tracteur Usurpé",
                  "category": "TRACTOR",
                  "pricePerDay": 220.00,
                  "ownerId": 10
                }
                """;
        mockMvc.perform(post("/api/equipments")
                        .header("Authorization", pendingToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(spoofPayload))
                .andExpect(status().isForbidden());

        // 5. Same agency approved by ADMIN -> immediately allowed without re-login
        doReturn(VerifiedUserDTO.builder()
                .id(20L).role("AGENCY").emailVerified(true).agencyVerificationStatus("VERIFIED").build())
                .when(userVerificationClient).fetchAuthenticatedUser(pendingToken);

        // Spoofing another ownerId still returns 403
        mockMvc.perform(post("/api/equipments")
                        .header("Authorization", pendingToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(spoofPayload))
                .andExpect(status().isForbidden());

        // Valid creation with own/omitted ownerId succeeds and forces ownerId=20
        MvcResult createdRes = mockMvc.perform(post("/api/equipments")
                        .header("Authorization", pendingToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(payload))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.ownerId").value(20))
                .andReturn();
        String eqId = createdRes.getResponse().getContentAsString().replaceAll(".*\"id\":(\\d+).*", "$1");

        // 6. Another verified agency (#10) cannot update, toggle availability, or delete #20's equipment -> 403
        mockMvc.perform(put("/api/equipments/" + eqId)
                        .header("Authorization", VERIFIED_TOKEN)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(payload))
                .andExpect(status().isForbidden());
        mockMvc.perform(patch("/api/equipments/" + eqId + "/availability")
                        .header("Authorization", VERIFIED_TOKEN)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"isAvailable\": false}"))
                .andExpect(status().isForbidden());
        mockMvc.perform(delete("/api/equipments/" + eqId)
                        .header("Authorization", VERIFIED_TOKEN))
                .andExpect(status().isForbidden());

        // 7. Agency #20 suspended by ADMIN -> immediately blocked on write operations -> 403
        doReturn(VerifiedUserDTO.builder()
                .id(20L).role("AGENCY").emailVerified(true).agencyVerificationStatus("SUSPENDED").build())
                .when(userVerificationClient).fetchAuthenticatedUser(pendingToken);
        mockMvc.perform(patch("/api/equipments/" + eqId + "/availability")
                        .header("Authorization", pendingToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"isAvailable\": false}"))
                .andExpect(status().isForbidden());
        mockMvc.perform(delete("/api/equipments/" + eqId)
                        .header("Authorization", pendingToken))
                .andExpect(status().isForbidden());

        // 8. User Service unavailable -> fail closed with 503
        doThrow(new UserVerificationUnavailableException("Unable to verify your agency status right now."))
                .when(userVerificationClient).fetchAuthenticatedUser(any());
        mockMvc.perform(post("/api/equipments")
                        .header("Authorization", VERIFIED_TOKEN)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(payload))
                .andExpect(status().isServiceUnavailable());

        // 9. Public GET endpoints remain accessible without token
        mockMvc.perform(get("/api/equipments"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.content", hasSize(1)));
        mockMvc.perform(get("/api/equipments/" + eqId))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.id").value(Long.parseLong(eqId)));
    }
}
