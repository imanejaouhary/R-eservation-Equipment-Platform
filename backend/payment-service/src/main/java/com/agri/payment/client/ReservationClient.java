package com.agri.payment.client;

import com.agri.payment.dto.ReservationSummaryDTO;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Component;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientResponseException;
import org.springframework.web.server.ResponseStatusException;

@Component
public class ReservationClient {

    private final RestClient restClient;

    public ReservationClient(
            @Value("${reservation.service.url:http://reservation-service:8083}") String reservationServiceUrl) {
        this.restClient = RestClient.builder()
                .baseUrl(reservationServiceUrl)
                .build();
    }

    public ReservationSummaryDTO getReservationById(Long reservationId) {
        try {
            ReservationSummaryDTO reservation = restClient.get()
                    .uri("/api/reservations/{id}", reservationId)
                    .retrieve()
                    .body(ReservationSummaryDTO.class);

            if (reservation == null || reservation.getId() == null) {
                throw new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Reservation not found with id: " + reservationId);
            }
            return reservation;
        } catch (RestClientResponseException ex) {
            if (ex.getStatusCode().value() == 404) {
                throw new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Reservation not found with id: " + reservationId);
            }
            throw new ResponseStatusException(
                    HttpStatus.BAD_GATEWAY,
                    "Unable to verify reservation amount with reservation-service.");
        } catch (ResponseStatusException ex) {
            throw ex;
        } catch (Exception ex) {
            throw new ResponseStatusException(
                    HttpStatus.SERVICE_UNAVAILABLE,
                    "Reservation service unavailable for payment amount verification.");
        }
    }
}
