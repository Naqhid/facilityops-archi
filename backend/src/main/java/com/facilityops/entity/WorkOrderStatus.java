package com.facilityops.entity;

/**
 * Must match the ck_wo_status check constraint.
 * PENDING is set by CREATE_WORK_ORDER, IN_PROGRESS by "start work", COMPLETED by COMPLETE_WORK_ORDER.
 * CANCELLED exists in the schema but no procedure sets it yet, so the API does not use it.
 */
public enum WorkOrderStatus {
    PENDING,
    IN_PROGRESS,
    COMPLETED,
    CANCELLED
}
