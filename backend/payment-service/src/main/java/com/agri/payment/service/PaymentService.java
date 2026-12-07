package com.agri.payment.service;

import com.agri.payment.client.ReservationClient;
import com.agri.payment.dto.PaymentRequestDTO;
import com.agri.payment.dto.PaymentResponseDTO;
import com.agri.payment.dto.ReservationSummaryDTO;
import com.agri.payment.model.Payment;
import com.agri.payment.model.PaymentStatus;
import com.agri.payment.repository.PaymentRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDateTime;
import java.util.List;
import java.util.UUID;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
@Slf4j
public class PaymentService {

    private final PaymentRepository paymentRepository;
    private final ReservationClient reservationClient;

    /**
     * Process a payment request with simulated payment gateway logic.
     * Enforces that the saved amount matches the official reservation total from reservation-service.
     */
    public PaymentResponseDTO processPayment(PaymentRequestDTO request) {
        if (request == null || request.getReservationId() == null || request.getUserId() == null) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "reservationId and userId are required.");
        }

        ReservationSummaryDTO officialReservation = reservationClient.getReservationById(request.getReservationId());
        if (officialReservation.getTotalPrice() == null
                || officialReservation.getTotalPrice().compareTo(BigDecimal.ZERO) <= 0) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Official reservation total price is invalid.");
        }

        if (officialReservation.getUserId() != null
                && !officialReservation.getUserId().equals(request.getUserId())) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Payment userId does not match reservation owner.");
        }

        BigDecimal officialAmount = officialReservation.getTotalPrice().setScale(2, RoundingMode.HALF_UP);
        if (request.getAmount() != null) {
            BigDecimal requestedAmount = request.getAmount().setScale(2, RoundingMode.HALF_UP);
            if (requestedAmount.compareTo(officialAmount) != 0) {
                throw new ResponseStatusException(
                        HttpStatus.BAD_REQUEST,
                        "Payment amount (" + requestedAmount + ") does not match official reservation amount (" + officialAmount + ").");
            }
        }

        log.info("Processing payment for reservationId={}, userId={}, officialAmount={}",
                request.getReservationId(), request.getUserId(), officialAmount);

        // Simulate payment processing: 90% success rate
        PaymentStatus status = simulatePaymentProcessing();
        String transactionId = generateTransactionId();

        Payment payment = Payment.builder()
                .reservationId(request.getReservationId())
                .userId(request.getUserId())
                .amount(officialAmount)
                .paymentMethod(request.getPaymentMethod() != null ? request.getPaymentMethod() : "CARD")
                .status(status)
                .transactionId(transactionId)
                .paymentDate(LocalDateTime.now())
                .build();

        Payment saved = paymentRepository.save(payment);
        log.info("Payment saved: id={}, status={}, transactionId={}", saved.getId(), saved.getStatus(), saved.getTransactionId());

        return toResponseDTO(saved);
    }

    public PaymentResponseDTO getPaymentById(Long id) {
        Payment payment = paymentRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Payment not found with id: " + id));
        return toResponseDTO(payment);
    }

    public List<PaymentResponseDTO> getPaymentsByReservationId(Long reservationId) {
        return paymentRepository.findByReservationId(reservationId)
                .stream()
                .map(this::toResponseDTO)
                .collect(Collectors.toList());
    }

    public List<PaymentResponseDTO> getPaymentsByUserId(Long userId) {
        return paymentRepository.findByUserIdOrderByPaymentDateDesc(userId)
                .stream()
                .map(this::toResponseDTO)
                .collect(Collectors.toList());
    }

    public List<PaymentResponseDTO> getAllPayments() {
        return paymentRepository.findAllByOrderByPaymentDateDesc()
                .stream()
                .map(this::toResponseDTO)
                .collect(Collectors.toList());
    }

    // ── Helpers ─────────────────────────────────────────────────────────────

    private PaymentStatus simulatePaymentProcessing() {
        // Simulate a 90% success rate
        double random = Math.random();
        if (random < 0.9) {
            return PaymentStatus.SUCCESS;
        } else {
            return PaymentStatus.FAILED;
        }
    }

    private String generateTransactionId() {
        return "TXN-" + UUID.randomUUID().toString().toUpperCase().replace("-", "").substring(0, 16);
    }

    private PaymentResponseDTO toResponseDTO(Payment payment) {
        return PaymentResponseDTO.builder()
                .id(payment.getId())
                .reservationId(payment.getReservationId())
                .userId(payment.getUserId())
                .amount(payment.getAmount())
                .paymentMethod(payment.getPaymentMethod())
                .status(payment.getStatus().name())
                .transactionId(payment.getTransactionId())
                .paymentDate(payment.getPaymentDate())
                .build();
    }
}
