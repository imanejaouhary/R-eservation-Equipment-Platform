package com.agri.user.dto;

import com.agri.user.entity.AgencyVerificationStatus;
import com.agri.user.entity.Role;
import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import com.fasterxml.jackson.annotation.JsonProperty;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
@JsonIgnoreProperties(value = {"emailVerified", "verified", "agencyVerificationStatus"}, allowGetters = true, ignoreUnknown = true)
public class UserDTO {

    private Long id;

    @NotBlank(message = "Username is required")
    private String username;

    @NotBlank(message = "Email is required")
    @Email(message = "Email must be valid")
    private String email;

    @NotBlank(message = "First name is required")
    private String firstName;

    @NotBlank(message = "Last name is required")
    private String lastName;

    private String phone;

    private String address;

    /**
     * Returned in responses as a string (e.g. "USER", "ADMIN", "AGENCY").
     * Ignored on registration — role is always forced to Role.USER.
     * Only modifiable via PUT /api/users/{id}/role (admin-only endpoint).
     */
    private Role role;

    @JsonProperty(access = JsonProperty.Access.WRITE_ONLY)
    private String password;

    private Boolean emailVerified;

    public boolean isEmailVerified() {
        return Boolean.TRUE.equals(emailVerified);
    }

    @JsonProperty("verified")
    public boolean isVerified() {
        return isEmailVerified();
    }

    private AgencyVerificationStatus agencyVerificationStatus;

    @Valid
    private AgencyProfileDTO agencyProfile;

}
