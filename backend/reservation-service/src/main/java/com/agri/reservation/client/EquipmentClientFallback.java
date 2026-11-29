package com.agri.reservation.client;

import com.agri.reservation.dto.EquipmentDTO;
import org.springframework.stereotype.Component;

import java.util.Collections;
import java.util.Map;

@Component
public class EquipmentClientFallback implements EquipmentClient {

    @Override
    public EquipmentDTO getEquipmentById(Long id) {
        return EquipmentDTO.builder()
                .id(id)
                .name("Équipement Temporairement Indisponible")
                .isAvailable(false)
                .build();
    }

    @Override
    public Map<String, Object> getEquipmentsByOwner(Long ownerId, int size) {
        return Collections.emptyMap();
    }
}
