package com.facilityops.dto.asset;

import com.facilityops.entity.AssetCategory;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Digits;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.PastOrPresent;
import jakarta.validation.constraints.Size;
import java.math.BigDecimal;
import java.time.LocalDate;

/** Body of POST /api/assets. New assets always start as AVAILABLE (set by ADD_ASSET). */
public record AssetCreateRequest(
        @NotBlank(message = "Asset code is required")
        @Size(max = 30, message = "Asset code must be at most 30 characters")
        String assetCode,

        @NotBlank(message = "Name is required")
        @Size(max = 150, message = "Name must be at most 150 characters")
        String name,

        @NotNull(message = "Category is required")
        AssetCategory category,

        @Size(max = 1000, message = "Description must be at most 1000 characters")
        String description,

        @PastOrPresent(message = "Purchase date cannot be in the future")
        LocalDate purchaseDate,

        @NotNull(message = "Cost is required")
        @DecimalMin(value = "0.00", message = "Cost cannot be negative")
        @Digits(integer = 10, fraction = 2, message = "Cost allows up to 10 digits and 2 decimals")
        BigDecimal cost,

        @NotNull(message = "Building is required")
        Long buildingId,

        /** Optional. When given, the room must belong to the building. */
        Long roomId) {
}
