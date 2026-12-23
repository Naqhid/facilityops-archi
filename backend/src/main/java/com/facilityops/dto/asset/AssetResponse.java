package com.facilityops.dto.asset;

import com.facilityops.entity.Asset;
import com.facilityops.entity.AssetCategory;
import com.facilityops.entity.AssetStatus;
import com.facilityops.entity.Room;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;

/** roomId, roomNumber and floorNumber are null for building-level assets. */
public record AssetResponse(
        Long assetId,
        String assetCode,
        String name,
        AssetCategory category,
        String description,
        LocalDate purchaseDate,
        BigDecimal cost,
        AssetStatus status,
        Long buildingId,
        String buildingCode,
        String buildingName,
        Long roomId,
        String roomNumber,
        Integer floorNumber,
        LocalDateTime createdAt,
        LocalDateTime updatedAt) {

    public static AssetResponse from(Asset a) {
        Room room = a.getRoom();
        return new AssetResponse(
                a.getAssetId(),
                a.getAssetCode(),
                a.getName(),
                a.getCategory(),
                a.getDescription(),
                a.getPurchaseDate(),
                a.getCost(),
                a.getStatus(),
                a.getBuilding().getBuildingId(),
                a.getBuilding().getBuildingCode(),
                a.getBuilding().getName(),
                room == null ? null : room.getRoomId(),
                room == null ? null : room.getRoomNumber(),
                room == null ? null : room.getFloor().getFloorNumber(),
                a.getCreatedAt(),
                a.getUpdatedAt());
    }
}
