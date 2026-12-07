package com.agri.payment.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class ReservationSummaryDTO {
    private Long id;
    private Long userId;
    private BigDecimal totalPrice;
    private String currency;
}
