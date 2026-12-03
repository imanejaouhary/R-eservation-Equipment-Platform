package com.agri.equipment.client;

import com.agri.equipment.dto.VerifiedUserDTO;
import com.agri.equipment.exception.UnauthorizedEquipmentAccessException;
import com.agri.equipment.exception.UserVerificationUnavailableException;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpHeaders;
import org.springframework.http.client.SimpleClientHttpRequestFactory;
import org.springframework.stereotype.Component;
import org.springframework.web.client.HttpClientErrorException;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientException;

import java.time.Duration;

@Component
public class UserVerificationClient {

    private final RestClient restClient;

    public UserVerificationClient(
            @Value("${application.user-service.url:http://localhost:8081}") String userServiceUrl) {
        SimpleClientHttpRequestFactory requestFactory = new SimpleClientHttpRequestFactory();
        requestFactory.setConnectTimeout(Duration.ofSeconds(3));
        requestFactory.setReadTimeout(Duration.ofSeconds(5));

        this.restClient = RestClient.builder()
                .baseUrl(userServiceUrl)
                .requestFactory(requestFactory)
                .build();
    }

    /**
     * Resolves the authenticated user's real identity, role, and live agency verification status
     * from User Service using the incoming Bearer token. Fails closed if unavailable.
     */
    public VerifiedUserDTO fetchAuthenticatedUser(String authorizationHeader) {
        if (authorizationHeader == null || !authorizationHeader.startsWith("Bearer ")) {
            throw new UnauthorizedEquipmentAccessException("Please sign in to manage equipment.");
        }
        String token = authorizationHeader.substring(7).trim();
        if (token.isEmpty()) {
            throw new UnauthorizedEquipmentAccessException("Please sign in to manage equipment.");
        }

        try {
            VerifiedUserDTO user = restClient.get()
                    .uri("/api/users/me")
                    .header(HttpHeaders.AUTHORIZATION, "Bearer " + token)
                    .retrieve()
                    .body(VerifiedUserDTO.class);

            if (user == null || user.getId() == null) {
                throw new UserVerificationUnavailableException(
                        "Unable to verify your agency status right now. Please try again later.");
            }
            return user;
        } catch (HttpClientErrorException.Unauthorized | HttpClientErrorException.Forbidden ex) {
            throw new UnauthorizedEquipmentAccessException(
                    "Your session has expired or is invalid. Please sign in again.");
        } catch (RestClientException ex) {
            throw new UserVerificationUnavailableException(
                    "Unable to verify your agency status right now. Please try again later.");
        }
    }
}
