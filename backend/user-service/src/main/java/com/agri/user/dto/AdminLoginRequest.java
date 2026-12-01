package com.agri.user.dto;

import jakarta.validation.constraints.NotBlank;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class AdminLoginRequest {

    @NotBlank(message = "L'identifiant ou l'adresse email est requis.")
    private String username;

    @NotBlank(message = "Le mot de passe est requis.")
    private String password;

    @NotBlank(message = "La validation du code secret administrateur est requise.")
    private String adminGateToken;
}
