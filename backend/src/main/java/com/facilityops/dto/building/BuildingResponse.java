package com.facilityops.dto.building;

import com.facilityops.entity.Building;
import java.time.LocalDateTime;

public record BuildingResponse(
        Long buildingId,
        String buildingCode,
        String name,
        String address,
        String description,
        LocalDateTime createdAt,
        LocalDateTime updatedAt) {

    public static BuildingResponse from(Building b) {
        return new BuildingResponse(b.getBuildingId(), b.getBuildingCode(), b.getName(), b.getAddress(),
                b.getDescription(), b.getCreatedAt(), b.getUpdatedAt());
    }
}
