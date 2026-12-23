package com.facilityops.dto.assignment;

import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.PastOrPresent;
import jakarta.validation.constraints.Size;
import java.time.LocalDate;

/** Body of POST /api/assignments. */
public record AssignAssetRequest(
        @NotNull(message = "Asset is required")
        Long assetId,

        @NotNull(message = "Employee is required")
        Long employeeId,

        /** Optional. Defaults to today (set by ASSIGN_ASSET). */
        @PastOrPresent(message = "Assignment date cannot be in the future")
        LocalDate assignedDate,

        @Size(max = 500, message = "Notes must be at most 500 characters")
        String notes) {
}
