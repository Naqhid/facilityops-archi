package com.facilityops.dto.report;

import java.time.LocalDateTime;

/** One maintenance request. Room, asset and work order fields are null when there is none. */
public record MaintenanceRequestReportRow(
        Long requestId,
        String requestNo,
        String title,
        String buildingCode,
        String roomNumber,
        String assetCode,
        String assetCategory,
        String priority,
        String status,
        String requestedByName,
        LocalDateTime createdAt,
        LocalDateTime resolvedAt,
        String woNumber) {
}
