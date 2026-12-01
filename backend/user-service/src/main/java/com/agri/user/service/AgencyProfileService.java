package com.agri.user.service;

import com.agri.user.dto.AgencyDocumentDTO;
import com.agri.user.dto.AgencyProfileDTO;
import com.agri.user.dto.AgencyVerificationRequest;
import com.agri.user.dto.UserDTO;
import com.agri.user.entity.AgencyDocument;
import com.agri.user.entity.AgencyProfile;
import com.agri.user.entity.AgencyVerificationStatus;
import com.agri.user.entity.Role;
import com.agri.user.entity.User;
import com.agri.user.repository.AgencyProfileRepository;
import com.agri.user.repository.UserRepository;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.Collections;
import java.util.List;
import java.util.stream.Collectors;

@Service
public class AgencyProfileService {

    private final AgencyProfileRepository agencyProfileRepository;
    private final UserRepository userRepository;

    public AgencyProfileService(AgencyProfileRepository agencyProfileRepository,
                                UserRepository userRepository) {
        this.agencyProfileRepository = agencyProfileRepository;
        this.userRepository = userRepository;
    }

    @Transactional(readOnly = true)
    public AgencyProfileDTO getAgencyProfile(Long userId, UserDTO actor) {
        User user = findAgencyUserOrThrow(userId);
        assertCanAccess(userId, actor);

        return agencyProfileRepository.findByUserId(userId)
                .map(this::mapToDTO)
                .orElseGet(() -> AgencyProfileDTO.builder()
                        .userId(user.getId())
                        .documents(Collections.emptyList())
                        .verificationStatus(AgencyVerificationStatus.PENDING)
                        .build());
    }

    @Transactional
    public AgencyProfileDTO createInitialAgencyProfile(User user, AgencyProfileDTO dto) {
        if (dto == null || trimToNull(dto.getCompanyName()) == null) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Company / Agency name is required for AGENCY registration");
        }
        if (trimToNull(dto.getBusinessSector()) == null) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Business sector is required for AGENCY registration");
        }

        AgencyProfile profile = AgencyProfile.builder()
                .user(user)
                .verificationStatus(AgencyVerificationStatus.PENDING)
                .verificationNotes(null)
                .verifiedAt(null)
                .build();

        applyProfileFields(profile, dto);
        AgencyProfile saved = agencyProfileRepository.save(profile);
        return mapToDTO(saved);
    }

    @Transactional
    public AgencyProfileDTO updateAgencyProfile(Long userId, AgencyProfileDTO dto, UserDTO actor) {
        User user = findAgencyUserOrThrow(userId);
        assertCanAccess(userId, actor);

        AgencyProfile profile = agencyProfileRepository.findByUserId(userId)
                .orElseGet(() -> AgencyProfile.builder()
                        .user(user)
                        .verificationStatus(AgencyVerificationStatus.PENDING)
                        .build());

        applyProfileFields(profile, dto);

        // Ne jamais modifier verificationStatus ici : géré uniquement par l'administrateur
        AgencyProfile saved = agencyProfileRepository.save(profile);
        return mapToDTO(saved);
    }

    private void applyProfileFields(AgencyProfile profile, AgencyProfileDTO dto) {
        profile.setCompanyName(trimToNull(dto.getCompanyName()));
        profile.setLogoUrl(trimToNull(dto.getLogoUrl()));
        profile.setDescription(trimToNull(dto.getDescription()));
        profile.setBusinessSector(trimToNull(dto.getBusinessSector()));
        profile.setFoundedYear(dto.getFoundedYear());

        profile.setAddress(trimToNull(dto.getAddress()));
        profile.setCity(trimToNull(dto.getCity()));
        profile.setRegion(trimToNull(dto.getRegion()));
        profile.setBusinessPhone(trimToNull(dto.getBusinessPhone()));
        profile.setBusinessEmail(trimToNull(dto.getBusinessEmail()));
        profile.setWebsite(trimToNull(dto.getWebsite()));

        profile.setIce(trimToNull(dto.getIce()));
        profile.setTaxId(trimToNull(dto.getTaxId()));
        profile.setTradeRegister(trimToNull(dto.getTradeRegister()));

        if (dto.getDocuments() != null) {
            List<AgencyDocument> mappedDocs = dto.getDocuments().stream()
                    .map(doc -> AgencyDocument.builder()
                            .title(doc.getTitle().trim())
                            .documentType(doc.getDocumentType().trim())
                            .fileUrl(doc.getFileUrl().trim())
                            .uploadedAt(doc.getUploadedAt() != null ? doc.getUploadedAt() : LocalDateTime.now())
                            .build())
                    .collect(Collectors.toCollection(ArrayList::new));
            profile.getDocuments().clear();
            profile.getDocuments().addAll(mappedDocs);
        }
    }

    @Transactional
    public AgencyProfileDTO updateVerificationStatus(Long userId, AgencyVerificationRequest request) {
        User user = findAgencyUserOrThrow(userId);

        AgencyProfile profile = agencyProfileRepository.findByUserId(userId)
                .orElseGet(() -> AgencyProfile.builder()
                        .user(user)
                        .verificationStatus(AgencyVerificationStatus.PENDING)
                        .build());

        profile.setVerificationStatus(request.getStatus());
        profile.setVerificationNotes(trimToNull(request.getNotes()));
        if (request.getStatus() == AgencyVerificationStatus.VERIFIED) {
            profile.setVerifiedAt(LocalDateTime.now());
        } else {
            profile.setVerifiedAt(null);
        }

        AgencyProfile saved = agencyProfileRepository.save(profile);
        return mapToDTO(saved);
    }

    private User findAgencyUserOrThrow(Long userId) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "User not found with id: " + userId));
        if (user.getRole() != Role.AGENCY) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Agency profile is only available for AGENCY accounts");
        }
        return user;
    }

    private void assertCanAccess(Long targetUserId, UserDTO actor) {
        if (actor == null) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Authentication required");
        }
        boolean isOwner = actor.getId() != null && actor.getId().equals(targetUserId);
        boolean isAdmin = actor.getRole() == Role.ADMIN;
        if (!isOwner && !isAdmin) {
            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "You are not allowed to access or modify this agency profile");
        }
    }

    private AgencyProfileDTO mapToDTO(AgencyProfile profile) {
        List<AgencyDocumentDTO> docDTOs = profile.getDocuments() == null
                ? Collections.emptyList()
                : profile.getDocuments().stream()
                        .map(d -> AgencyDocumentDTO.builder()
                                .title(d.getTitle())
                                .documentType(d.getDocumentType())
                                .fileUrl(d.getFileUrl())
                                .uploadedAt(d.getUploadedAt())
                                .build())
                        .collect(Collectors.toList());

        return AgencyProfileDTO.builder()
                .userId(profile.getUser().getId())
                .companyName(profile.getCompanyName())
                .logoUrl(profile.getLogoUrl())
                .description(profile.getDescription())
                .businessSector(profile.getBusinessSector())
                .foundedYear(profile.getFoundedYear())
                .address(profile.getAddress())
                .city(profile.getCity())
                .region(profile.getRegion())
                .businessPhone(profile.getBusinessPhone())
                .businessEmail(profile.getBusinessEmail())
                .website(profile.getWebsite())
                .ice(profile.getIce())
                .taxId(profile.getTaxId())
                .tradeRegister(profile.getTradeRegister())
                .documents(docDTOs)
                .verificationStatus(profile.getVerificationStatus() != null
                        ? profile.getVerificationStatus()
                        : AgencyVerificationStatus.PENDING)
                .verificationNotes(profile.getVerificationNotes())
                .verifiedAt(profile.getVerifiedAt())
                .updatedAt(profile.getUpdatedAt())
                .build();
    }

    private String trimToNull(String value) {
        if (value == null) return null;
        String trimmed = value.trim();
        return trimmed.isEmpty() ? null : trimmed;
    }
}
