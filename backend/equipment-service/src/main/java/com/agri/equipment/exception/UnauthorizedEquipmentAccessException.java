package com.agri.equipment.exception;

public class UnauthorizedEquipmentAccessException extends RuntimeException {
    public UnauthorizedEquipmentAccessException(String message) {
        super(message);
    }
}
