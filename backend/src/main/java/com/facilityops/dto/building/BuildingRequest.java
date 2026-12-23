package com.facilityops.dto.building;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record BuildingRequest(
        @NotBlank(message = "Building code is required")
        @Size(max = 20, message = "Building code must be at most 20 characters")
        String buildingCode,

        @NotBlank(message = "Name is required")
        @Size(max = 150, message = "Name must be at most 150 characters")
        String name,

        @NotBlank(message = "Address is required")
        @Size(max = 300, message = "Address must be at most 300 characters")
        String address,

        @Size(max = 1000, message = "Description must be at most 1000 characters")
        String description) {
}
