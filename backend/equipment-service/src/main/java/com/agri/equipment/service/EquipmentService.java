package com.agri.equipment.service;

import com.agri.equipment.client.UserVerificationClient;
import com.agri.equipment.dto.EquipmentRequestDTO;
import com.agri.equipment.dto.EquipmentResponseDTO;
import com.agri.equipment.dto.VerifiedUserDTO;
import com.agri.equipment.exception.EquipmentNotFoundException;
import com.agri.equipment.exception.ForbiddenEquipmentAccessException;
import com.agri.equipment.mapper.EquipmentMapper;
import com.agri.equipment.model.Equipment;
import com.agri.equipment.model.EquipmentCategory;
import com.agri.equipment.model.EquipmentStatus;
import com.agri.equipment.repository.EquipmentRepository;
import com.agri.equipment.repository.EquipmentSpecification;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;

@Service
@RequiredArgsConstructor
public class EquipmentService {

    private final EquipmentRepository equipmentRepository;
    private final EquipmentMapper equipmentMapper;
    private final UserVerificationClient userVerificationClient;

    @Transactional(readOnly = true)
    public Page<EquipmentResponseDTO> getAllEquipments(
            String search,
            EquipmentCategory category,
            EquipmentStatus status,
            Boolean isAvailable,
            Long ownerId,
            String location,
            BigDecimal minPrice,
            BigDecimal maxPrice,
            Pageable pageable) {

        Specification<Equipment> spec = EquipmentSpecification.withFilters(
                search, category, status, isAvailable, ownerId, location, minPrice, maxPrice);
        return equipmentRepository.findAll(spec, pageable)
                .map(equipmentMapper::toResponseDTO);
    }

    @Transactional(readOnly = true)
    public EquipmentResponseDTO getEquipmentById(Long id) {
        return equipmentMapper.toResponseDTO(findOrThrow(id));
    }

    @Transactional
    public EquipmentResponseDTO createEquipment(EquipmentRequestDTO request, String authorizationHeader) {
        VerifiedUserDTO actor = requireVerifiedEquipmentManager(authorizationHeader);
        boolean isAdmin = isAdmin(actor);

        if (!isAdmin && request.getOwnerId() != null && !request.getOwnerId().equals(actor.getId())) {
            throw new ForbiddenEquipmentAccessException(
                    "You cannot register equipment on behalf of another agency.");
        }

        Equipment equipment = equipmentMapper.toEntity(request);
        if (!isAdmin) {
            equipment.setOwnerId(actor.getId());
        }
        Equipment saved = equipmentRepository.save(equipment);
        return equipmentMapper.toResponseDTO(saved);
    }

    @Transactional
    public EquipmentResponseDTO updateEquipment(Long id, EquipmentRequestDTO request, String authorizationHeader) {
        VerifiedUserDTO actor = requireVerifiedEquipmentManager(authorizationHeader);
        Equipment existing = findOrThrow(id);
        enforceOwnership(existing, actor);

        boolean isAdmin = isAdmin(actor);
        if (!isAdmin && request.getOwnerId() != null && !request.getOwnerId().equals(actor.getId())) {
            throw new ForbiddenEquipmentAccessException(
                    "You cannot reassign equipment to another agency.");
        }

        equipmentMapper.updateEntity(existing, request);
        if (!isAdmin) {
            existing.setOwnerId(actor.getId());
        }
        Equipment saved = equipmentRepository.save(existing);
        return equipmentMapper.toResponseDTO(saved);
    }

    @Transactional
    public EquipmentResponseDTO updateAvailability(Long id, boolean isAvailable, String authorizationHeader) {
        VerifiedUserDTO actor = requireVerifiedEquipmentManager(authorizationHeader);
        Equipment existing = findOrThrow(id);
        enforceOwnership(existing, actor);

        if (isAvailable && existing.getStatus() != EquipmentStatus.OPERATIONAL) {
            throw new IllegalStateException(
                    "Un équipement avec le statut " + existing.getStatus() + " ne peut pas être rendu disponible");
        }
        existing.setIsAvailable(isAvailable);
        Equipment saved = equipmentRepository.save(existing);
        return equipmentMapper.toResponseDTO(saved);
    }

    @Transactional
    public void deleteEquipment(Long id, String authorizationHeader) {
        VerifiedUserDTO actor = requireVerifiedEquipmentManager(authorizationHeader);
        Equipment existing = findOrThrow(id);
        enforceOwnership(existing, actor);

        equipmentRepository.delete(existing);
    }

    private VerifiedUserDTO requireVerifiedEquipmentManager(String authorizationHeader) {
        VerifiedUserDTO actor = userVerificationClient.fetchAuthenticatedUser(authorizationHeader);

        if (!Boolean.TRUE.equals(actor.getEmailVerified())) {
            throw new ForbiddenEquipmentAccessException(
                    "Please verify your email address before managing equipment.");
        }

        String role = normalizeUpper(actor.getRole());
        if ("ADMIN".equals(role)) {
            return actor;
        }

        if ("AGENCY".equals(role)) {
            String verificationStatus = normalizeUpper(actor.getAgencyVerificationStatus());
            if ("VERIFIED".equals(verificationStatus)) {
                return actor;
            }
            if ("SUSPENDED".equals(verificationStatus)) {
                throw new ForbiddenEquipmentAccessException(
                        "Your agency account is currently suspended. Equipment management is disabled.");
            }
            throw new ForbiddenEquipmentAccessException(
                    "Your agency is pending administrator approval. Equipment management will be enabled once verified.");
        }

        throw new ForbiddenEquipmentAccessException(
                "Only verified agricultural agencies can manage equipment.");
    }

    private void enforceOwnership(Equipment existing, VerifiedUserDTO actor) {
        if (isAdmin(actor)) {
            return;
        }
        if (existing.getOwnerId() == null || !existing.getOwnerId().equals(actor.getId())) {
            throw new ForbiddenEquipmentAccessException(
                    "You can only manage equipment belonging to your own agency.");
        }
    }

    private boolean isAdmin(VerifiedUserDTO actor) {
        return "ADMIN".equals(normalizeUpper(actor.getRole()));
    }

    private String normalizeUpper(String value) {
        return value == null ? "" : value.trim().replaceFirst("^ROLE_", "").toUpperCase();
    }

    private Equipment findOrThrow(Long id) {
        return equipmentRepository.findById(id)
                .orElseThrow(() -> new EquipmentNotFoundException(id));
    }
}
