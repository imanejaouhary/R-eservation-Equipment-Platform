package com.agri.user.dto;

import jakarta.validation.constraints.NotBlank;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class AdminAccessCodeRequest {

    @NotBlank(message = "Le code d'accès administrateur est requis.")
    private String accessCode;
}
