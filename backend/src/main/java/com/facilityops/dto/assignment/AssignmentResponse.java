package com.facilityops.dto.assignment;

import com.facilityops.entity.AssetAssignment;
import com.facilityops.entity.AssignmentStatus;
import java.time.LocalDate;
import java.time.LocalDateTime;

/** returnDate is null while the assignment is ACTIVE. */
public record AssignmentResponse(
        Long assignmentId,
        Long assetId,
        String assetCode,
        String assetName,
        Long employeeId,
        String employeeCode,
        String employeeName,
        LocalDate assignedDate,
        LocalDate returnDate,
        AssignmentStatus status,
        String notes,
        LocalDateTime createdAt,
        LocalDateTime updatedAt) {

    public static AssignmentResponse from(AssetAssignment a) {
        return new AssignmentResponse(
                a.getAssignmentId(),
                a.getAsset().getAssetId(),
                a.getAsset().getAssetCode(),
                a.getAsset().getName(),
                a.getEmployee().getEmployeeId(),
                a.getEmployee().getEmployeeCode(),
                a.getEmployee().getFullName(),
                a.getAssignedDate(),
                a.getReturnDate(),
                a.getStatus(),
                a.getNotes(),
                a.getCreatedAt(),
                a.getUpdatedAt());
    }
}
