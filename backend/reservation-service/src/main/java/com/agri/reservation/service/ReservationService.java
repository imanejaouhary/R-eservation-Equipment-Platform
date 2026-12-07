package com.agri.reservation.service;

import com.agri.reservation.client.EquipmentClient;
import com.agri.reservation.client.PaymentClient;
import com.agri.reservation.client.UserClient;
import com.agri.reservation.dto.*;
import com.agri.reservation.model.Reservation;
import com.agri.reservation.model.ReservationStatus;
import com.agri.reservation.repository.ReservationRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.temporal.ChronoUnit;
import java.util.Collections;
import java.util.List;
import java.util.Map;
import java.util.Objects;

@Service
@RequiredArgsConstructor
@Slf4j
public class ReservationService {

    private static final BigDecimal OPERATOR_DAILY_RATE = new BigDecimal("180.00");
    private static final BigDecimal DELIVERY_FLAT_FEE = new BigDecimal("95.00");
    private static final BigDecimal SERVICE_FEE_RATE = new BigDecimal("0.05");
    private static final String DEFAULT_CURRENCY = "DH";

    private final ReservationRepository reservationRepository;
    private final UserClient userClient;
    private final EquipmentClient equipmentClient;
    private final PaymentClient paymentClient;

    public List<Reservation> getAllReservations() {
        return reservationRepository.findAll();
    }

    public Reservation getReservationById(Long id) {
        return reservationRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "Réservation non trouvée avec l'ID: " + id));
    }

    public ReservationDetailsDTO getReservationDetails(Long id) {
        Reservation reservation = getReservationById(id);

        UserDTO user = null;
        try {
            user = userClient.getUserById(reservation.getUserId());
        } catch (Exception e) {
            log.error("Erreur lors de la récupération de l'utilisateur: {}", e.getMessage());
        }

        EquipmentDTO equipment = null;
        try {
            equipment = equipmentClient.getEquipmentById(reservation.getEquipmentId());
        } catch (Exception e) {
            log.error("Erreur lors de la récupération de l'équipement: {}", e.getMessage());
        }

        return ReservationDetailsDTO.builder()
                .reservation(reservation)
                .user(user)
                .equipment(equipment)
                .build();
    }

    @Transactional
    public Reservation createReservation(Reservation reservation) {
        log.info("Création d'une nouvelle réservation pour user={} et équipement={}",
                reservation.getUserId(), reservation.getEquipmentId());

        if (reservation.getStartDate() != null && reservation.getEndDate() != null
                && (reservation.getEndDate().toLocalDate().isBefore(reservation.getStartDate().toLocalDate())
                || !reservation.getEndDate().isAfter(reservation.getStartDate()))) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST, "End date must not be before start date.");
        }

        boolean overlaps = reservationRepository.existsOverlappingReservation(
                reservation.getEquipmentId(),
                reservation.getStartDate(),
                reservation.getEndDate());
        if (overlaps) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "This machine is already reserved for the selected dates.");
        }

        // Récupération du tarif officiel depuis equipment-service (ne jamais faire confiance aux montants du frontend)
        EquipmentDTO equipment;
        try {
            equipment = equipmentClient.getEquipmentById(reservation.getEquipmentId());
        } catch (Exception e) {
            log.error("Impossible de contacter le service équipement pour le calcul du prix: {}", e.getMessage());
            throw new ResponseStatusException(
                    HttpStatus.SERVICE_UNAVAILABLE,
                    "Unable to verify equipment pricing right now. Please try again.");
        }

        if (equipment == null || equipment.getPricePerDay() == null) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Equipment price per day is unavailable.");
        }

        long rawDays = ChronoUnit.DAYS.between(
                reservation.getStartDate().toLocalDate(),
                reservation.getEndDate().toLocalDate()) + 1;
        int days = (int) Math.max(1L, rawDays);

        boolean withOperator = Boolean.TRUE.equals(reservation.getWithOperator());
        boolean withDelivery = Boolean.TRUE.equals(reservation.getWithDelivery());

        BigDecimal pricePerDay = equipment.getPricePerDay().setScale(2, RoundingMode.HALF_UP);
        BigDecimal equipmentCost = pricePerDay.multiply(BigDecimal.valueOf(days)).setScale(2, RoundingMode.HALF_UP);
        BigDecimal operatorCost = withOperator
                ? OPERATOR_DAILY_RATE.multiply(BigDecimal.valueOf(days)).setScale(2, RoundingMode.HALF_UP)
                : BigDecimal.ZERO.setScale(2, RoundingMode.HALF_UP);
        BigDecimal deliveryCost = withDelivery
                ? DELIVERY_FLAT_FEE
                : BigDecimal.ZERO.setScale(2, RoundingMode.HALF_UP);
        BigDecimal subtotal = equipmentCost.add(operatorCost).add(deliveryCost).setScale(2, RoundingMode.HALF_UP);
        BigDecimal serviceFee = subtotal.multiply(SERVICE_FEE_RATE).setScale(2, RoundingMode.HALF_UP);
        BigDecimal totalPrice = subtotal.add(serviceFee).setScale(2, RoundingMode.HALF_UP);

        reservation.setWithOperator(withOperator);
        reservation.setWithDelivery(withDelivery);
        reservation.setDays(days);
        reservation.setPricePerDay(pricePerDay);
        reservation.setEquipmentCost(equipmentCost);
        reservation.setOperatorCost(operatorCost);
        reservation.setDeliveryCost(deliveryCost);
        reservation.setSubtotal(subtotal);
        reservation.setServiceFee(serviceFee);
        reservation.setTotalPrice(totalPrice);
        reservation.setCurrency(DEFAULT_CURRENCY);

        reservation.setStatus(ReservationStatus.PENDING);
        return reservationRepository.save(reservation);
    }

    @Transactional
    public Reservation confirmAndPayReservation(Long id, String paymentMethod) {
        Reservation reservation = getReservationById(id);

        if (reservation.getStatus() == ReservationStatus.CONFIRMED) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "La réservation est déjà confirmée");
        }

        if (reservation.getTotalPrice() == null || reservation.getTotalPrice().compareTo(BigDecimal.ZERO) <= 0) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Le montant officiel de la réservation est invalide.");
        }

        BigDecimal officialAmount = reservation.getTotalPrice().setScale(2, RoundingMode.HALF_UP);
        PaymentRequestDTO paymentRequest = PaymentRequestDTO.builder()
                .reservationId(reservation.getId())
                .userId(reservation.getUserId())
                .amount(officialAmount)
                .paymentMethod(paymentMethod != null ? paymentMethod : "CARD")
                .build();

        PaymentResponseDTO paymentResponse;
        try {
            paymentResponse = paymentClient.processPayment(paymentRequest);
        } catch (Exception e) {
            log.error("Échec de l'appel au service de paiement pour la réservation {}: {}", id, e.getMessage());
            throw new ResponseStatusException(
                    HttpStatus.BAD_GATEWAY,
                    "Payment service unavailable. Reservation remains pending.");
        }

        if (paymentResponse == null || !"SUCCESS".equalsIgnoreCase(paymentResponse.getStatus())) {
            throw new ResponseStatusException(
                    HttpStatus.PAYMENT_REQUIRED,
                    "Payment failed. Please try a different payment method.");
        }

        log.info("Paiement effectué avec succès: ID={}", paymentResponse.getId());
        reservation.setStatus(ReservationStatus.CONFIRMED);
        return reservationRepository.save(reservation);
    }

    public List<Reservation> getReservationsByUser(Long userId) {
        return reservationRepository.findByUserId(userId);
    }

    public List<Reservation> getReservationsByEquipment(Long equipmentId) {
        return reservationRepository.findByEquipmentId(equipmentId);
    }

    public List<Reservation> getReservationsByEquipmentIds(List<Long> equipmentIds) {
        if (equipmentIds == null || equipmentIds.isEmpty()) {
            return Collections.emptyList();
        }
        return reservationRepository.findByEquipmentIdIn(equipmentIds);
    }

    @SuppressWarnings("unchecked")
    public List<Reservation> getReservationsByOwner(Long ownerId) {
        try {
            Map<String, Object> page = equipmentClient.getEquipmentsByOwner(ownerId, 200);
            Object contentObj = page != null ? page.get("content") : null;
            if (!(contentObj instanceof List<?> items)) {
                return Collections.emptyList();
            }
            List<Long> equipmentIds = items.stream()
                    .filter(Map.class::isInstance)
                    .map(item -> ((Map<String, Object>) item).get("id"))
                    .filter(Objects::nonNull)
                    .map(id -> Long.valueOf(id.toString()))
                    .toList();
            return getReservationsByEquipmentIds(equipmentIds);
        } catch (Exception e) {
            log.error("Erreur lors de la récupération des réservations du propriétaire {}: {}", ownerId, e.getMessage());
            return Collections.emptyList();
        }
    }

    @Transactional
    public Reservation cancelReservation(Long id) {
        Reservation reservation = getReservationById(id);
        reservation.setStatus(ReservationStatus.CANCELLED);
        return reservationRepository.save(reservation);
    }

    @Transactional
    public Reservation completeReservation(Long id) {
        Reservation reservation = getReservationById(id);
        reservation.setStatus(ReservationStatus.COMPLETED);
        return reservationRepository.save(reservation);
    }

    public void deleteReservation(Long id) {
        reservationRepository.deleteById(id);
    }
}
