package com.facilityops.dto.floor;

import com.facilityops.entity.Floor;
import java.time.LocalDateTime;

public record FloorResponse(
        Long floorId,
        Long buildingId,
        String buildingCode,
        String buildingName,
        Integer floorNumber,
        String description,
        LocalDateTime createdAt,
        LocalDateTime updatedAt) {

    public static FloorResponse from(Floor f) {
        return new FloorResponse(f.getFloorId(), f.getBuilding().getBuildingId(), f.getBuilding().getBuildingCode(),
                f.getBuilding().getName(), f.getFloorNumber(), f.getDescription(),
                f.getCreatedAt(), f.getUpdatedAt());
    }
}
