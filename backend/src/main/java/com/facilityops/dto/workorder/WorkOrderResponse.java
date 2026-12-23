package com.facilityops.dto.workorder;

import com.facilityops.entity.MaintenanceRequest;
import com.facilityops.entity.Priority;
import com.facilityops.entity.RequestStatus;
import com.facilityops.entity.WorkOrder;
import com.facilityops.entity.WorkOrderStatus;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;

/**
 * The request fields describe the maintenance request the work order belongs to.
 * roomNumber and the asset fields are null when the request has no room or asset.
 * completionDate and cost are null until the work order is completed.
 */
public record WorkOrderResponse(
        Long workOrderId,
        String woNumber,
        Long requestId,
        String requestNo,
        String requestTitle,
        Priority requestPriority,
        RequestStatus requestStatus,
        String buildingCode,
        String buildingName,
        String roomNumber,
        Long assetId,
        String assetCode,
        String assetName,
        Long assignedToId,
        String technicianCode,
        String technicianName,
        String workDescription,
        WorkOrderStatus status,
        LocalDate scheduledDate,
        LocalDate completionDate,
        BigDecimal cost,
        LocalDateTime createdAt,
        LocalDateTime updatedAt) {

    public static WorkOrderResponse from(WorkOrder w) {
        MaintenanceRequest r = w.getRequest();
        return new WorkOrderResponse(
                w.getWorkOrderId(),
                w.getWoNumber(),
                r.getRequestId(),
                r.getRequestNo(),
                r.getTitle(),
                r.getPriority(),
                r.getStatus(),
                r.getBuilding().getBuildingCode(),
                r.getBuilding().getName(),
                r.getRoom() == null ? null : r.getRoom().getRoomNumber(),
                r.getAsset() == null ? null : r.getAsset().getAssetId(),
                r.getAsset() == null ? null : r.getAsset().getAssetCode(),
                r.getAsset() == null ? null : r.getAsset().getName(),
                w.getAssignedTo().getEmployeeId(),
                w.getAssignedTo().getEmployeeCode(),
                w.getAssignedTo().getFullName(),
                w.getWorkDescription(),
                w.getStatus(),
                w.getScheduledDate(),
                w.getCompletionDate(),
                w.getCost(),
                w.getCreatedAt(),
                w.getUpdatedAt());
    }
}
