package com.facilityops.dto.floor;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

public record FloorRequest(
        @NotNull(message = "Building is required")
        Long buildingId,

        @NotNull(message = "Floor number is required")
        @Min(value = -10, message = "Floor number must be at least -10")
        @Max(value = 200, message = "Floor number must be at most 200")
        Integer floorNumber,

        @Size(max = 300, message = "Description must be at most 300 characters")
        String description) {
}
