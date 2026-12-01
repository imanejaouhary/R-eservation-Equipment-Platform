package com.agri.user.dto;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class AdminAccessVerifyResponse {
    private boolean valid;
    private String adminGateToken;
    private long expiresInSeconds;
    private String message;
}
