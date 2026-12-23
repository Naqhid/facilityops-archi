package com.facilityops.dto.report;

import java.math.BigDecimal;
import java.time.LocalDate;

/** One asset. roomNumber is null for building-level assets; purchaseDate may be null. */
public record AssetRegisterRow(
        Long assetId,
        String assetCode,
        String name,
        String category,
        String status,
        String buildingCode,
        String buildingName,
        String roomNumber,
        LocalDate purchaseDate,
        BigDecimal cost) {
}
