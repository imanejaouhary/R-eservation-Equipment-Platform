package com.agri.user.entity;

import jakarta.persistence.*;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;

@Entity
@Table(name = "agency_profiles")
@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class AgencyProfile {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @OneToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "user_id", nullable = false, unique = true)
    private User user;

    // 1. Identité de l'agence
    @Column(name = "company_name", length = 180)
    private String companyName;

    @Column(name = "logo_url", columnDefinition = "TEXT")
    private String logoUrl;

    @Column(columnDefinition = "TEXT")
    private String description;

    @Column(name = "business_sector", length = 120)
    private String businessSector;

    @Column(name = "founded_year")
    private Integer foundedYear;

    // 2. Coordonnées professionnelles
    @Column(length = 300)
    private String address;

    @Column(length = 100)
    private String city;

    @Column(length = 100)
    private String region;

    @Column(name = "business_phone", length = 40)
    private String businessPhone;

    @Column(name = "business_email", length = 180)
    private String businessEmail;

    @Column(length = 255)
    private String website;

    // 3. Informations administratives
    @Column(length = 60)
    private String ice;

    @Column(name = "tax_id", length = 60)
    private String taxId;

    @Column(name = "trade_register", length = 80)
    private String tradeRegister;

    @ElementCollection(fetch = FetchType.EAGER)
    @CollectionTable(name = "agency_profile_documents", joinColumns = @JoinColumn(name = "agency_profile_id"))
    @Builder.Default
    private List<AgencyDocument> documents = new ArrayList<>();

    // 4. Vérification professionnelle (indépendante de emailVerified)
    @Enumerated(EnumType.STRING)
    @Column(name = "verification_status", nullable = false, length = 20)
    @Builder.Default
    private AgencyVerificationStatus verificationStatus = AgencyVerificationStatus.PENDING;

    @Column(name = "verification_notes", length = 500)
    private String verificationNotes;

    @Column(name = "verified_at")
    private LocalDateTime verifiedAt;

    @Column(name = "updated_at")
    private LocalDateTime updatedAt;

    @PrePersist
    @PreUpdate
    protected void touchUpdatedAt() {
        this.updatedAt = LocalDateTime.now();
        if (this.verificationStatus == null) {
            this.verificationStatus = AgencyVerificationStatus.PENDING;
        }
    }
}
