package com.agri.equipment.exception;

public class ForbiddenEquipmentAccessException extends RuntimeException {
    public ForbiddenEquipmentAccessException(String message) {
        super(message);
    }
}
