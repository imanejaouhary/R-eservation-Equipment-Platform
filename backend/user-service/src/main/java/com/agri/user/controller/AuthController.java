// src/main/java/com/agri/user/controller/AuthController.java
package com.agri.user.controller;

import com.agri.user.dto.AuthResponse;
import com.agri.user.dto.LoginRequest;
import com.agri.user.dto.ResendVerificationRequest;
import com.agri.user.dto.UserDTO;
import com.agri.user.service.EmailService;
import com.agri.user.service.UserService;
import com.agri.user.util.JwtUtil;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

import java.util.Map;

@RestController
@RequestMapping("/api/auth")
public class AuthController {

    private final UserService userService;
    private final JwtUtil jwtUtil;
    private final EmailService emailService;

    public AuthController(UserService userService, JwtUtil jwtUtil, EmailService emailService) {
        this.userService = userService;
        this.jwtUtil = jwtUtil;
        this.emailService = emailService;
    }

    @PostMapping("/login")
    public ResponseEntity<AuthResponse> login(@Valid @RequestBody LoginRequest request) {
        UserDTO user = userService.authenticate(request);
        if (!user.isEmailVerified()) {
            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "Veuillez vérifier votre adresse email avant de vous connecter.");
        }
        String token = jwtUtil.generateToken(user.getId(), user.getUsername(), user.getRole().name());
        return ResponseEntity.ok(new AuthResponse(token, user));
    }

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
    public ResponseEntity<Map<String, String>> resendVerification(@RequestBody @Valid ResendVerificationRequest body) {
        String message = emailService.resendVerificationEmail(body.getEmail());
        return ResponseEntity.ok(Map.of("message", message));
    }
}
