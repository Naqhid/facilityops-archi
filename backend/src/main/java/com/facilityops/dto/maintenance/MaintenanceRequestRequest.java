package com.facilityops.dto.maintenance;

import com.facilityops.entity.Priority;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

/** Body of POST /api/maintenance-requests and PUT /api/maintenance-requests/{id}. */
public record MaintenanceRequestRequest(
        @NotBlank(message = "Title is required")
        @Size(max = 200, message = "Title must be at most 200 characters")
        String title,

        @Size(max = 2000, message = "Description must be at most 2000 characters")
        String description,

        @NotNull(message = "Building is required")
        Long buildingId,

        /** Optional. When given, the room must belong to the building. */
        Long roomId,

        /** Optional. When given, the asset must be in the building (and in the room, if it has one). */
        Long assetId,

        /** The employee who reported the problem. Must be active. */
        @NotNull(message = "Requester is required")
        Long requestedById,

        /** Optional. A new request defaults to MEDIUM; on update, omitting it keeps the current priority. */
        Priority priority) {
}
