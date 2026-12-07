package com.agri.reservation.service;

import com.agri.reservation.client.EquipmentClient;
import com.agri.reservation.client.PaymentClient;
import com.agri.reservation.client.UserClient;
import com.agri.reservation.dto.EquipmentDTO;
import com.agri.reservation.dto.PaymentRequestDTO;
import com.agri.reservation.dto.PaymentResponseDTO;
import com.agri.reservation.model.Reservation;
import com.agri.reservation.model.ReservationStatus;
import com.agri.reservation.repository.ReservationRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class ReservationServicePricingTest {

    @Mock
    private ReservationRepository reservationRepository;

    @Mock
    private UserClient userClient;

    @Mock
    private EquipmentClient equipmentClient;

    @Mock
    private PaymentClient paymentClient;

    @InjectMocks
    private ReservationService reservationService;

    private EquipmentDTO sampleEquipment;

    @BeforeEach
    void setUp() {
        sampleEquipment = EquipmentDTO.builder()
                .id(9L)
                .name("John Deere 5075E")
                .category("TRACTOR")
                .status("OPERATIONAL")
                .pricePerDay(new BigDecimal("200.00"))
                .isAvailable(true)
                .build();
    }

    private Reservation buildRequest(LocalDateTime start, LocalDateTime end, Boolean withOperator, Boolean withDelivery) {
        return Reservation.builder()
                .userId(14L)
                .equipmentId(9L)
                .startDate(start)
                .endDate(end)
                .withOperator(withOperator)
                .withDelivery(withDelivery)
                .totalPrice(new BigDecimal("1.00")) // tampered client value must be ignored
                .build();
    }

    @Test
    void createReservation_oneDayWithoutOptions_calculatesOfficialAmounts() {
        when(reservationRepository.existsOverlappingReservation(any(), any(), any())).thenReturn(false);
        when(equipmentClient.getEquipmentById(9L)).thenReturn(sampleEquipment);
        when(reservationRepository.save(any(Reservation.class))).thenAnswer(inv -> inv.getArgument(0));

        Reservation res = reservationService.createReservation(
                buildRequest(
                        LocalDateTime.of(2026, 12, 10, 8, 0),
                        LocalDateTime.of(2026, 12, 10, 18, 0),
                        false,
                        false));

        assertEquals(1, res.getDays());
        assertEquals(new BigDecimal("200.00"), res.getEquipmentCost());
        assertEquals(new BigDecimal("0.00"), res.getOperatorCost());
        assertEquals(new BigDecimal("0.00"), res.getDeliveryCost());
        assertEquals(new BigDecimal("200.00"), res.getSubtotal());
        assertEquals(new BigDecimal("10.00"), res.getServiceFee());
        assertEquals(new BigDecimal("210.00"), res.getTotalPrice());
        assertEquals("DH", res.getCurrency());
        assertEquals(ReservationStatus.PENDING, res.getStatus());
    }

    @Test
    void createReservation_oneDayWithOperator_calculatesOfficialAmounts() {
        when(reservationRepository.existsOverlappingReservation(any(), any(), any())).thenReturn(false);
        when(equipmentClient.getEquipmentById(9L)).thenReturn(sampleEquipment);
        when(reservationRepository.save(any(Reservation.class))).thenAnswer(inv -> inv.getArgument(0));

        Reservation res = reservationService.createReservation(
                buildRequest(
                        LocalDateTime.of(2026, 12, 10, 8, 0),
                        LocalDateTime.of(2026, 12, 10, 18, 0),
                        true,
                        false));

        assertEquals(1, res.getDays());
        assertEquals(new BigDecimal("200.00"), res.getEquipmentCost());
        assertEquals(new BigDecimal("180.00"), res.getOperatorCost());
        assertEquals(new BigDecimal("0.00"), res.getDeliveryCost());
        assertEquals(new BigDecimal("380.00"), res.getSubtotal());
        assertEquals(new BigDecimal("19.00"), res.getServiceFee());
        assertEquals(new BigDecimal("399.00"), res.getTotalPrice());
    }

    @Test
    void createReservation_oneDayWithDelivery_calculatesOfficialAmountsWithHalfUpRounding() {
        when(reservationRepository.existsOverlappingReservation(any(), any(), any())).thenReturn(false);
        when(equipmentClient.getEquipmentById(9L)).thenReturn(sampleEquipment);
        when(reservationRepository.save(any(Reservation.class))).thenAnswer(inv -> inv.getArgument(0));

        Reservation res = reservationService.createReservation(
                buildRequest(
                        LocalDateTime.of(2026, 12, 10, 8, 0),
                        LocalDateTime.of(2026, 12, 10, 18, 0),
                        false,
                        true));

        assertEquals(1, res.getDays());
        assertEquals(new BigDecimal("295.00"), res.getSubtotal());
        assertEquals(new BigDecimal("14.75"), res.getServiceFee());
        assertEquals(new BigDecimal("309.75"), res.getTotalPrice());
    }

    @Test
    void createReservation_oneDayWithOperatorAndDelivery_calculatesOfficialAmounts() {
        when(reservationRepository.existsOverlappingReservation(any(), any(), any())).thenReturn(false);
        when(equipmentClient.getEquipmentById(9L)).thenReturn(sampleEquipment);
        when(reservationRepository.save(any(Reservation.class))).thenAnswer(inv -> inv.getArgument(0));

        Reservation res = reservationService.createReservation(
                buildRequest(
                        LocalDateTime.of(2026, 12, 10, 8, 0),
                        LocalDateTime.of(2026, 12, 10, 18, 0),
                        true,
                        true));

        assertEquals(1, res.getDays());
        assertEquals(new BigDecimal("200.00"), res.getEquipmentCost());
        assertEquals(new BigDecimal("180.00"), res.getOperatorCost());
        assertEquals(new BigDecimal("95.00"), res.getDeliveryCost());
        assertEquals(new BigDecimal("475.00"), res.getSubtotal());
        assertEquals(new BigDecimal("23.75"), res.getServiceFee());
        assertEquals(new BigDecimal("498.75"), res.getTotalPrice());
    }

    @Test
    void createReservation_fourCalendarDays_countsInclusiveDays() {
        when(reservationRepository.existsOverlappingReservation(any(), any(), any())).thenReturn(false);
        when(equipmentClient.getEquipmentById(9L)).thenReturn(sampleEquipment);
        when(reservationRepository.save(any(Reservation.class))).thenAnswer(inv -> inv.getArgument(0));

        Reservation res = reservationService.createReservation(
                buildRequest(
                        LocalDateTime.of(2026, 12, 10, 8, 0),
                        LocalDateTime.of(2026, 12, 13, 18, 0),
                        true,
                        true));

        assertEquals(4, res.getDays());
        assertEquals(new BigDecimal("800.00"), res.getEquipmentCost());
        assertEquals(new BigDecimal("720.00"), res.getOperatorCost());
        assertEquals(new BigDecimal("95.00"), res.getDeliveryCost());
        assertEquals(new BigDecimal("1615.00"), res.getSubtotal());
        assertEquals(new BigDecimal("80.75"), res.getServiceFee());
        assertEquals(new BigDecimal("1695.75"), res.getTotalPrice());
    }

    @Test
    void createReservation_endDateBeforeStartDate_throwsBadRequest() {
        ResponseStatusException ex = assertThrows(ResponseStatusException.class, () ->
                reservationService.createReservation(
                        buildRequest(
                                LocalDateTime.of(2026, 12, 13, 8, 0),
                                LocalDateTime.of(2026, 12, 10, 18, 0),
                                false,
                                false)));

        assertEquals(HttpStatus.BAD_REQUEST, ex.getStatusCode());
        verify(reservationRepository, never()).save(any());
    }

    @Test
    void confirmAndPayReservation_usesOfficialTotalAndDoesNotConfirmOnFailedPayment() {
        Reservation existing = Reservation.builder()
                .id(10L)
                .userId(14L)
                .equipmentId(9L)
                .totalPrice(new BigDecimal("498.75"))
                .status(ReservationStatus.PENDING)
                .build();

        when(reservationRepository.findById(10L)).thenReturn(Optional.of(existing));
        when(paymentClient.processPayment(any(PaymentRequestDTO.class))).thenReturn(
                PaymentResponseDTO.builder().id(55L).status("FAILED").build());

        ResponseStatusException ex = assertThrows(ResponseStatusException.class, () ->
                reservationService.confirmAndPayReservation(10L, "CARD"));

        assertEquals(HttpStatus.PAYMENT_REQUIRED, ex.getStatusCode());
        verify(reservationRepository, never()).save(any());

        ArgumentCaptor<PaymentRequestDTO> captor = ArgumentCaptor.forClass(PaymentRequestDTO.class);
        verify(paymentClient).processPayment(captor.capture());
        assertEquals(new BigDecimal("498.75"), captor.getValue().getAmount());
    }
}
