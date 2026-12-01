package com.agri.user.dto;

import com.agri.user.entity.AgencyVerificationStatus;
import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.Size;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;
import java.util.List;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
@JsonIgnoreProperties(
        value = {"userId", "verificationStatus", "verificationNotes", "verifiedAt", "updatedAt"},
        allowGetters = true,
        ignoreUnknown = true
)
public class AgencyProfileDTO {

    private Long userId;

    // 1. Identité de l'agence
    @Size(max = 180, message = "Company name must be at most 180 characters")
    private String companyName;

    @Size(max = 2000000, message = "Logo is too large")
    private String logoUrl;

    @Size(max = 3000, message = "Description must be at most 3000 characters")
    private String description;

    @Size(max = 120, message = "Business sector must be at most 120 characters")
    private String businessSector;

    @Min(value = 1900, message = "Founded year must be after 1900")
    @Max(value = 2100, message = "Founded year is invalid")
    private Integer foundedYear;

    // 2. Coordonnées professionnelles
    @Size(max = 300, message = "Address must be at most 300 characters")
    private String address;

    @Size(max = 100, message = "City must be at most 100 characters")
    private String city;

    @Size(max = 100, message = "Region must be at most 100 characters")
    private String region;

    @Size(max = 40, message = "Business phone must be at most 40 characters")
    private String businessPhone;

    @Email(message = "Business email must be valid")
    @Size(max = 180, message = "Business email must be at most 180 characters")
    private String businessEmail;

    @Size(max = 255, message = "Website must be at most 255 characters")
    private String website;

    // 3. Informations administratives
    @Size(max = 60, message = "ICE must be at most 60 characters")
    private String ice;

    @Size(max = 60, message = "Tax ID (IF) must be at most 60 characters")
    private String taxId;

    @Size(max = 80, message = "Trade register (RC) must be at most 80 characters")
    private String tradeRegister;

    @Valid
    private List<AgencyDocumentDTO> documents;

    // 4. Statut professionnel géré uniquement côté backend / ADMIN
    private AgencyVerificationStatus verificationStatus;
    private String verificationNotes;
    private LocalDateTime verifiedAt;
    private LocalDateTime updatedAt;
}
