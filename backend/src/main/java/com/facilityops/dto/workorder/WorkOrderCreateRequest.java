package com.facilityops.dto.workorder;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import java.time.LocalDate;

/** Body of POST /api/work-orders: converts an OPEN maintenance request into a work order. */
public record WorkOrderCreateRequest(
        @NotNull(message = "Maintenance request is required")
        Long requestId,

        /** The technician. Must be an active employee. */
        @NotNull(message = "Technician is required")
        Long assignedToId,

        @NotBlank(message = "Work description is required")
        @Size(max = 2000, message = "Work description must be at most 2000 characters")
        String workDescription,

        /** Optional planned date. */
        LocalDate scheduledDate) {
}
