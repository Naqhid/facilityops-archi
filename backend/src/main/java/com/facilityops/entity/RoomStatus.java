package com.facilityops.entity;

/** Must match the ck_rooms_status check constraint. */
public enum RoomStatus {
    AVAILABLE,
    OCCUPIED,
    MAINTENANCE,
    UNAVAILABLE
}
