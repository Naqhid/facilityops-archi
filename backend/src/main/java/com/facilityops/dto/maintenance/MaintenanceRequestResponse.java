package com.facilityops.dto.maintenance;

import com.facilityops.entity.MaintenanceRequest;
import com.facilityops.entity.Priority;
import com.facilityops.entity.RequestStatus;
import com.facilityops.entity.Room;
import java.time.LocalDateTime;

/** roomId, roomNumber, floorNumber and the asset fields are null when the request has no room or asset. */
public record MaintenanceRequestResponse(
        Long requestId,
        String requestNo,
        String title,
        String description,
        Long buildingId,
        String buildingCode,
        String buildingName,
        Long roomId,
        String roomNumber,
        Integer floorNumber,
        Long assetId,
        String assetCode,
        String assetName,
        Long requestedById,
        String requestedByCode,
        String requestedByName,
        Priority priority,
        RequestStatus status,
        LocalDateTime resolvedAt,
        LocalDateTime createdAt,
        LocalDateTime updatedAt) {

    public static MaintenanceRequestResponse from(MaintenanceRequest r) {
        Room room = r.getRoom();
        return new MaintenanceRequestResponse(
                r.getRequestId(),
                r.getRequestNo(),
                r.getTitle(),
                r.getDescription(),
                r.getBuilding().getBuildingId(),
                r.getBuilding().getBuildingCode(),
                r.getBuilding().getName(),
                room == null ? null : room.getRoomId(),
                room == null ? null : room.getRoomNumber(),
                room == null ? null : room.getFloor().getFloorNumber(),
                r.getAsset() == null ? null : r.getAsset().getAssetId(),
                r.getAsset() == null ? null : r.getAsset().getAssetCode(),
                r.getAsset() == null ? null : r.getAsset().getName(),
                r.getRequestedBy().getEmployeeId(),
                r.getRequestedBy().getEmployeeCode(),
                r.getRequestedBy().getFullName(),
                r.getPriority(),
                r.getStatus(),
                r.getResolvedAt(),
                r.getCreatedAt(),
                r.getUpdatedAt());
    }
}
