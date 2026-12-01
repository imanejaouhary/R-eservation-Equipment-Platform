package com.agri.user.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class AgencyDocumentDTO {

    @NotBlank(message = "Document title is required")
    @Size(max = 150, message = "Document title must be at most 150 characters")
    private String title;

    @NotBlank(message = "Document type is required")
    @Size(max = 40, message = "Document type must be at most 40 characters")
    private String documentType;

    @NotBlank(message = "Document link or reference is required")
    @Size(max = 2000000, message = "Document content is too large")
    private String fileUrl;

    private LocalDateTime uploadedAt;
}
