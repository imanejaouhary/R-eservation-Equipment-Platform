package com.agri.user.controller;

import com.agri.user.dto.AdminAccessCodeRequest;
import com.agri.user.dto.AdminAccessVerifyResponse;
import com.agri.user.dto.AdminLoginRequest;
import com.agri.user.dto.AuthResponse;
import com.agri.user.dto.LoginRequest;
import com.agri.user.dto.UserDTO;
import com.agri.user.entity.Role;
import com.agri.user.service.AdminAccessService;
import com.agri.user.service.UserService;
import com.agri.user.util.JwtUtil;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;

import java.util.Map;

@RestController
@RequestMapping("/api/users/admin")
public class AdminAccessController {

    private static final Logger log = LoggerFactory.getLogger(AdminAccessController.class);

    private final AdminAccessService adminAccessService;
    private final UserService userService;
    private final JwtUtil jwtUtil;

    public AdminAccessController(AdminAccessService adminAccessService,
                                 UserService userService,
                                 JwtUtil jwtUtil) {
        this.adminAccessService = adminAccessService;
        this.userService = userService;
        this.jwtUtil = jwtUtil;
    }

    @PostMapping("/verify-access-code")
    public ResponseEntity<AdminAccessVerifyResponse> verifyAccessCode(
            @Valid @RequestBody AdminAccessCodeRequest request,
            HttpServletRequest httpRequest) {
        String clientIp = extractClientKey(httpRequest);
        AdminAccessVerifyResponse response = adminAccessService.verifyAccessCode(request.getAccessCode(), clientIp);
        return ResponseEntity.ok(response);
    }

    @PostMapping("/login")
    public ResponseEntity<AuthResponse> adminLogin(
            @Valid @RequestBody AdminLoginRequest request,
            HttpServletRequest httpRequest) {
        String clientIp = extractClientKey(httpRequest);
        adminAccessService.ensureAdminLoginAllowed(clientIp);

        AdminAccessService.GateTokenInfo gateInfo =
                adminAccessService.validateAdminGateToken(request.getAdminGateToken());

        LoginRequest credentials = new LoginRequest();
        credentials.setUsername(request.getUsername());
        credentials.setPassword(request.getPassword());

        UserDTO user;
        try {
            user = userService.authenticate(credentials);
        } catch (ResponseStatusException ex) {
            if (ex.getStatusCode() == HttpStatus.UNAUTHORIZED) {
                adminAccessService.recordFailedAdminLogin(clientIp);
            }
            throw ex;
        }

        if (user.getRole() != Role.ADMIN) {
            log.warn("Non-admin user '{}' with role '{}' attempted admin login",
                    user.getUsername(), user.getRole());
            adminAccessService.recordFailedAdminLogin(clientIp);
            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "Accès refusé : privilèges administrateur requis.");
        }

        if (!user.isEmailVerified()) {
            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "Veuillez vérifier votre adresse email avant de vous connecter.");
        }

        adminAccessService.clearAdminLoginFailures(clientIp);
        adminAccessService.consumeAdminGateToken(gateInfo);

        String token = jwtUtil.generateToken(user.getId(), user.getUsername(), user.getRole().name());
        return ResponseEntity.ok(new AuthResponse(token, user));
    }

    @GetMapping("/session")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<Map<String, Object>> verifyAdminSession(Authentication authentication) {
        if (authentication == null || !(authentication.getPrincipal() instanceof UserDTO actor)
                || actor.getRole() != Role.ADMIN) {
            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "Accès refusé : privilèges administrateur requis.");
        }
        return ResponseEntity.ok(Map.of(
                "authenticated", true,
                "userId", actor.getId(),
                "username", actor.getUsername(),
                "role", actor.getRole().name()
        ));
    }

    private String extractClientKey(HttpServletRequest request) {
        String forwarded = request.getHeader("X-Forwarded-For");
        String remoteAddr = request.getRemoteAddr() != null ? request.getRemoteAddr() : "unknown";
        if (forwarded != null && !forwarded.isBlank()) {
            String firstHop = forwarded.split(",")[0].trim();
            if (!firstHop.isBlank()) {
                return remoteAddr + "|" + firstHop;
            }
        }
        return remoteAddr;
    }
}
