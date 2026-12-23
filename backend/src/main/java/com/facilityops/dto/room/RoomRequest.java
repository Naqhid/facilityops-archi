package com.facilityops.dto.room;

import com.facilityops.entity.RoomStatus;
import com.facilityops.entity.RoomType;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

public record RoomRequest(
        @NotNull(message = "Floor is required")
        Long floorId,

        @NotBlank(message = "Room number is required")
        @Size(max = 20, message = "Room number must be at most 20 characters")
        String roomNumber,

        @NotNull(message = "Room type is required")
        RoomType roomType,

        @NotNull(message = "Capacity is required")
        @Min(value = 0, message = "Capacity cannot be negative")
        @Max(value = 9999, message = "Capacity must be at most 9999")
        Integer capacity,

        /** Optional. Defaults to AVAILABLE when omitted. */
        RoomStatus status) {
}
