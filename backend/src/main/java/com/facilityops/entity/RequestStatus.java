package com.facilityops.entity;

/**
 * Must match the ck_mr_status check constraint.
 * OPEN -> IN_PROGRESS (CREATE_WORK_ORDER) -> RESOLVED (COMPLETE_WORK_ORDER) -> CLOSED (manual).
 * An OPEN request can also be closed directly.
 */
public enum RequestStatus {
    OPEN,
    IN_PROGRESS,
    RESOLVED,
    CLOSED
}
