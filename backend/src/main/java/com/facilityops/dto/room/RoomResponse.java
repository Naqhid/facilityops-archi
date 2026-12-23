package com.facilityops.dto.room;

import com.facilityops.entity.Room;
import com.facilityops.entity.RoomStatus;
import com.facilityops.entity.RoomType;
import java.time.LocalDateTime;

public record RoomResponse(
        Long roomId,
        Long floorId,
        Integer floorNumber,
        Long buildingId,
        String buildingCode,
        String buildingName,
        String roomNumber,
        RoomType roomType,
        Integer capacity,
        RoomStatus status,
        LocalDateTime createdAt,
        LocalDateTime updatedAt) {

    public static RoomResponse from(Room r) {
        return new RoomResponse(
                r.getRoomId(),
                r.getFloor().getFloorId(),
                r.getFloor().getFloorNumber(),
                r.getFloor().getBuilding().getBuildingId(),
                r.getFloor().getBuilding().getBuildingCode(),
                r.getFloor().getBuilding().getName(),
                r.getRoomNumber(),
                r.getRoomType(),
                r.getCapacity(),
                r.getStatus(),
                r.getCreatedAt(),
                r.getUpdatedAt());
    }
}
