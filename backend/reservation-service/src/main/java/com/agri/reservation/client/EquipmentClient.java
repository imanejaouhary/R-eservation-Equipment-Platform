package com.agri.reservation.client;

import com.agri.reservation.dto.EquipmentDTO;
import org.springframework.cloud.openfeign.FeignClient;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestParam;

import java.util.Map;

@FeignClient(name = "equipment-service", url = "${application.clients.equipment-service.url:}", fallback = EquipmentClientFallback.class)
public interface EquipmentClient {

    @GetMapping("/api/equipments/{id}")
    EquipmentDTO getEquipmentById(@PathVariable("id") Long id);

    @GetMapping("/api/equipments")
    Map<String, Object> getEquipmentsByOwner(@RequestParam("ownerId") Long ownerId,
                                             @RequestParam(value = "size", defaultValue = "200") int size);
}
