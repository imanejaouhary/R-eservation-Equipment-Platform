package com.agri.payment.service;

import com.agri.payment.client.ReservationClient;
import com.agri.payment.dto.PaymentRequestDTO;
import com.agri.payment.dto.PaymentResponseDTO;
import com.agri.payment.dto.ReservationSummaryDTO;
import com.agri.payment.model.Payment;
import com.agri.payment.repository.PaymentRepository;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;

import java.math.BigDecimal;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class PaymentServiceTest {

    @Mock
    private PaymentRepository paymentRepository;

    @Mock
    private ReservationClient reservationClient;

    @InjectMocks
    private PaymentService paymentService;

    @Test
    void processPayment_persistsOfficialReservationAmount() {
        when(reservationClient.getReservationById(10L)).thenReturn(
                ReservationSummaryDTO.builder()
                        .id(10L)
                        .userId(14L)
                        .totalPrice(new BigDecimal("498.75"))
                        .currency("DH")
                        .build());

        when(paymentRepository.save(any(Payment.class))).thenAnswer(inv -> {
            Payment p = inv.getArgument(0);
            p.setId(99L);
            return p;
        });

        PaymentResponseDTO res = paymentService.processPayment(
                PaymentRequestDTO.builder()
                        .reservationId(10L)
                        .userId(14L)
                        .amount(new BigDecimal("498.75"))
                        .paymentMethod("CARD")
                        .build());

        assertEquals(99L, res.getId());
        assertEquals(new BigDecimal("498.75"), res.getAmount());
        assertEquals("CARD", res.getPaymentMethod());
    }

    @Test
    void processPayment_rejectsMismatchedAmount() {
        when(reservationClient.getReservationById(10L)).thenReturn(
                ReservationSummaryDTO.builder()
                        .id(10L)
                        .userId(14L)
                        .totalPrice(new BigDecimal("498.75"))
                        .currency("DH")
                        .build());

        ResponseStatusException ex = assertThrows(ResponseStatusException.class, () ->
                paymentService.processPayment(
                        PaymentRequestDTO.builder()
                                .reservationId(10L)
                                .userId(14L)
                                .amount(new BigDecimal("200.00"))
                                .paymentMethod("CARD")
                                .build()));

        assertEquals(HttpStatus.BAD_REQUEST, ex.getStatusCode());
        verify(paymentRepository, never()).save(any());
    }

    @Test
    void processPayment_rejectsMismatchedUserId() {
        when(reservationClient.getReservationById(10L)).thenReturn(
                ReservationSummaryDTO.builder()
                        .id(10L)
                        .userId(14L)
                        .totalPrice(new BigDecimal("498.75"))
                        .currency("DH")
                        .build());

        ResponseStatusException ex = assertThrows(ResponseStatusException.class, () ->
                paymentService.processPayment(
                        PaymentRequestDTO.builder()
                                .reservationId(10L)
                                .userId(999L)
                                .amount(new BigDecimal("498.75"))
                                .paymentMethod("CARD")
                                .build()));

        assertEquals(HttpStatus.BAD_REQUEST, ex.getStatusCode());
        verify(paymentRepository, never()).save(any());
    }
}
