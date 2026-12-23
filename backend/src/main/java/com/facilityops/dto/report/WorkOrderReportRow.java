package com.facilityops.dto.report;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;

/** One work order. completionDate and cost are null until it is completed; assetCode is null without an asset. */
public record WorkOrderReportRow(
        Long workOrderId,
        String woNumber,
        String requestNo,
        String requestTitle,
        String buildingCode,
        String assetCode,
        String technicianName,
        String priority,
        String status,
        LocalDate scheduledDate,
        LocalDate completionDate,
        BigDecimal cost,
        LocalDateTime createdAt) {
}
