package com.agri.equipment.mapper;

import com.agri.equipment.dto.EquipmentRequestDTO;
import com.agri.equipment.dto.EquipmentResponseDTO;
import com.agri.equipment.model.Equipment;
import com.agri.equipment.model.EquipmentStatus;
import org.springframework.stereotype.Component;

@Component
public class EquipmentMapper {

    public Equipment toEntity(EquipmentRequestDTO dto) {
        EquipmentStatus status = dto.getStatus() != null ? dto.getStatus() : EquipmentStatus.OPERATIONAL;
        boolean available = dto.getIsAvailable() != null ? dto.getIsAvailable() : true;

        Equipment equipment = Equipment.builder()
                .name(dto.getName().trim())
                .description(dto.getDescription())
                .category(dto.getCategory())
                .pricePerDay(dto.getPricePerDay())
                .status(status)
                .isAvailable(available)
                .ownerId(dto.getOwnerId())
                .location(dto.getLocation())
                .imageUrl(dto.getImageUrl())
                .horsePower(dto.getHorsePower())
                .year(dto.getYear())
                .instantBook(dto.getInstantBook() != null ? dto.getInstantBook() : false)
                .build();
        equipment.enforceAvailabilityConsistency();
        return equipment;
    }

    /**
     * Met à jour une entité {@link Equipment} existante à partir d'un {@link EquipmentRequestDTO}.
     * <p>
     * Sémantique de mise à jour (rétrocompatible avec les payloads frontend partiels) :
     * <ul>
     *   <li>Les champs obligatoires ({@code name}, {@code category}, {@code pricePerDay}) sont toujours mis à jour.</li>
     *   <li>Les champs optionnels omis ({@code null}) conservent leur valeur existante afin d'éviter toute perte
     *       accidentelle de données lors d'appels PUT partiels ou hérités.</li>
     *   <li>Les champs texte optionnels ({@code description}, {@code location}, {@code imageUrl}) peuvent être
     *       explicitement effacés en envoyant une chaîne vide {@code ""} (normalisée en {@code null}).</li>
     *   <li>{@code instantBook} peut être réinitialisé en envoyant {@code false}.</li>
     * </ul>
     */
    public void updateEntity(Equipment equipment, EquipmentRequestDTO dto) {
        equipment.setName(dto.getName().trim());
        if (dto.getDescription() != null) {
            equipment.setDescription(normalizeOptionalText(dto.getDescription()));
        }
        equipment.setCategory(dto.getCategory());
        equipment.setPricePerDay(dto.getPricePerDay());
        if (dto.getStatus() != null) {
            equipment.setStatus(dto.getStatus());
        }
        if (dto.getIsAvailable() != null) {
            equipment.setIsAvailable(dto.getIsAvailable());
        }
        if (dto.getOwnerId() != null) {
            equipment.setOwnerId(dto.getOwnerId());
        }
        if (dto.getLocation() != null) {
            equipment.setLocation(normalizeOptionalText(dto.getLocation()));
        }
        if (dto.getImageUrl() != null) {
            equipment.setImageUrl(normalizeOptionalText(dto.getImageUrl()));
        }
        if (dto.getHorsePower() != null) {
            equipment.setHorsePower(dto.getHorsePower());
        }
        if (dto.getYear() != null) {
            equipment.setYear(dto.getYear());
        }
        if (dto.getInstantBook() != null) {
            equipment.setInstantBook(dto.getInstantBook());
        }
        equipment.enforceAvailabilityConsistency();
    }

    private String normalizeOptionalText(String value) {
        String trimmed = value.trim();
        return trimmed.isEmpty() ? null : trimmed;
    }

    public EquipmentResponseDTO toResponseDTO(Equipment equipment) {
        return EquipmentResponseDTO.builder()
                .id(equipment.getId())
                .name(equipment.getName())
                .description(equipment.getDescription())
                .category(equipment.getCategory() != null ? equipment.getCategory().name() : null)
                .status(equipment.getStatus() != null ? equipment.getStatus().name() : null)
                .pricePerDay(equipment.getPricePerDay())
                .isAvailable(equipment.getIsAvailable())
                .ownerId(equipment.getOwnerId())
                .location(equipment.getLocation())
                .imageUrl(equipment.getImageUrl())
                .horsePower(equipment.getHorsePower())
                .year(equipment.getYear())
                .instantBook(equipment.getInstantBook())
                .createdAt(equipment.getCreatedAt())
                .updatedAt(equipment.getUpdatedAt())
                .build();
    }
}
