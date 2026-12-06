package com.agri.user.controller;

import com.agri.user.dto.AgencyProfileDTO;
import com.agri.user.dto.AgencyVerificationRequest;
import com.agri.user.dto.AuthResponse;
import com.agri.user.dto.LoginRequest;
import com.agri.user.dto.ResendVerificationRequest;
import com.agri.user.dto.RoleUpdateRequest;
import com.agri.user.dto.UserDTO;
import com.agri.user.service.AgencyProfileService;
import com.agri.user.service.EmailService;
import com.agri.user.service.UserService;
import com.agri.user.util.JwtUtil;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/users")
public class UserController {

    private final UserService userService;
    private final JwtUtil jwtUtil;
    private final EmailService emailService;
    private final AgencyProfileService agencyProfileService;

    public UserController(UserService userService,
                          JwtUtil jwtUtil,
                          EmailService emailService,
                          AgencyProfileService agencyProfileService) {
        this.userService = userService;
        this.jwtUtil = jwtUtil;
        this.emailService = emailService;
        this.agencyProfileService = agencyProfileService;
    }

    // ─── LOGIN ───────────────────────────────────────────────────────────────
    @PostMapping("/login")
    public ResponseEntity<AuthResponse> login(@Valid @RequestBody LoginRequest request) {
        UserDTO user = userService.authenticate(request);
        if (!user.isEmailVerified()) {
            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "Veuillez vérifier votre adresse email avant de vous connecter.");
        }
        String token = jwtUtil.generateToken(user.getId(), user.getUsername(), user.getRole().name());
        AuthResponse response = new AuthResponse(token, user);
        return ResponseEntity.ok(response);
    }

    // ─── EMAIL VERIFICATION (accessible via API Gateway /api/users/**) ──────
    @GetMapping("/verify-email")
    public ResponseEntity<Map<String, String>> verifyEmail(@RequestParam("token") String token) {
        String message = emailService.verifyEmailToken(token);
        return ResponseEntity.ok(Map.of("message", message));
    }

    @PostMapping("/verify-code")
    public ResponseEntity<Map<String, String>> verifyCode(@RequestBody Map<String, String> body) {
        String message = emailService.verifyEmailCode(body.get("email"), body.get("code"));
        return ResponseEntity.ok(Map.of("message", message));
    }

    @PostMapping("/resend-verification")
    public ResponseEntity<Map<String, String>> resendVerification(@Valid @RequestBody ResendVerificationRequest body) {
        String message = emailService.resendVerificationEmail(body.getEmail());
        return ResponseEntity.ok(Map.of("message", message));
    }

    // ─── USERNAME AVAILABILITY ──────────────────────────────────────────────
    @GetMapping("/check-username")
    public ResponseEntity<Map<String, Object>> checkUsernameAvailability(
            @RequestParam("username") String username,
            @RequestParam(value = "excludeUserId", required = false) Long excludeUserId) {
        String trimmed = username == null ? "" : username.trim();
        if (trimmed.length() < 3) {
            return ResponseEntity.ok(Map.of(
                    "username", trimmed,
                    "available", false,
                    "reason", "too_short"
            ));
        }
        boolean available = userService.isUsernameAvailable(trimmed, excludeUserId);
        return ResponseEntity.ok(Map.of(
                "username", trimmed,
                "available", available
        ));
    }

    // ─── CURRENT AUTHENTICATED USER ─────────────────────────────────────────
    @GetMapping("/me")
    public ResponseEntity<UserDTO> getCurrentUser(Authentication authentication) {
        if (authentication == null || !(authentication.getPrincipal() instanceof UserDTO dto)) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Authentication required");
        }
        return ResponseEntity.ok(dto);
    }

    // ─── GET ALL (admin only) ───────────────────────────────────────────────
    @GetMapping
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<List<UserDTO>> getAllUsers() {
        return ResponseEntity.ok(userService.getAllUsers());
    }

    // ─── PUBLIC AGENCY SUMMARIES (for Explore equipment cards) ─────────────
    @GetMapping("/agencies/public")
    public ResponseEntity<List<Map<String, Object>>> getPublicAgencies(
            @RequestParam(required = false) List<Long> ids) {
        return ResponseEntity.ok(agencyProfileService.getPublicAgencySummaries(ids));
    }

    // ─── GET BY ID (authenticated) ────────────────────────────────────────
    @GetMapping("/{id}")
    public ResponseEntity<UserDTO> getUserById(@PathVariable Long id) {
        return ResponseEntity.ok(userService.getUserById(id));
    }

    // ─── CREATE / REGISTER (public) ───────────────────────────────────────
    @PostMapping
    public ResponseEntity<UserDTO> createUser(@Valid @RequestBody UserDTO userDTO) {
        UserDTO created = userService.createUser(userDTO);
        return ResponseEntity.status(HttpStatus.CREATED).body(created);
    }

    @PostMapping("/register")
    public ResponseEntity<UserDTO> registerUser(@Valid @RequestBody UserDTO userDTO) {
        UserDTO created = userService.createUser(userDTO);
        return ResponseEntity.status(HttpStatus.CREATED).body(created);
    }

    // ─── UPDATE PROFILE (authenticated) ─────────────────────────────────────
    @PutMapping("/{id}")
    public ResponseEntity<UserDTO> updateUser(
            @PathVariable Long id,
            @Valid @RequestBody UserDTO userDTO) {
        UserDTO updated = userService.updateUser(id, userDTO);
        return ResponseEntity.ok(updated);
    }

    // ─── UPDATE ROLE (admin only) ────────────────────────────────────────
    @PutMapping("/{id}/role")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<UserDTO> updateRole(
            @PathVariable Long id,
            @Valid @RequestBody RoleUpdateRequest request) {
        UserDTO updated = userService.updateRole(id, request);
        return ResponseEntity.ok(updated);
    }

    // ─── DELETE (admin only) ───────────────────────────────────────────────
    @DeleteMapping("/{id}")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<Void> deleteUser(@PathVariable Long id) {
        userService.deleteUser(id);
        return ResponseEntity.noContent().build();
    }

    // ─── AGENCY ENTERPRISE PROFILE ─────────────────────────────────────────
    @GetMapping("/{id}/agency-profile")
    public ResponseEntity<AgencyProfileDTO> getAgencyProfile(
            @PathVariable Long id,
            Authentication authentication) {
        UserDTO actor = authentication != null && authentication.getPrincipal() instanceof UserDTO dto ? dto : null;
        return ResponseEntity.ok(agencyProfileService.getAgencyProfile(id, actor));
    }

    @PutMapping("/{id}/agency-profile")
    public ResponseEntity<AgencyProfileDTO> updateAgencyProfile(
            @PathVariable Long id,
            @Valid @RequestBody AgencyProfileDTO request,
            Authentication authentication) {
        UserDTO actor = authentication != null && authentication.getPrincipal() instanceof UserDTO dto ? dto : null;
        return ResponseEntity.ok(agencyProfileService.updateAgencyProfile(id, request, actor));
    }

    @PutMapping("/{id}/agency-profile/verification")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<AgencyProfileDTO> updateAgencyVerification(
            @PathVariable Long id,
            @Valid @RequestBody AgencyVerificationRequest request) {
        return ResponseEntity.ok(agencyProfileService.updateVerificationStatus(id, request));
    }
}
