package com.agri.equipment.dto;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
@JsonIgnoreProperties(ignoreUnknown = true)
public class VerifiedUserDTO {
    private Long id;
    private String username;
    private String email;
    private String role;
    private Boolean emailVerified;
    private String agencyVerificationStatus;
}
