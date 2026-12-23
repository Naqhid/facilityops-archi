package com.facilityops.dto.report;

import java.time.LocalDate;

/** One assignment. returnDate is null while ACTIVE; daysHeld counts up to today for active assignments. */
public record AssetAssignmentRow(
        Long assignmentId,
        String assetCode,
        String assetName,
        String category,
        String employeeCode,
        String employeeName,
        String departmentName,
        String buildingCode,
        LocalDate assignedDate,
        LocalDate returnDate,
        String status,
        long daysHeld) {
}
