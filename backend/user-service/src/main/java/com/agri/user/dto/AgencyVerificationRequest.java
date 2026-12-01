package com.agri.user.dto;

import com.agri.user.entity.AgencyVerificationStatus;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import lombok.Data;

@Data
public class AgencyVerificationRequest {

    @NotNull(message = "Verification status is required")
    private AgencyVerificationStatus status;

    @Size(max = 500, message = "Notes must be at most 500 characters")
    private String notes;
}
