package com.facilityops.entity;

/**
 * Must match the ck_assets_status check constraint.
 * ASSIGNED is set by ASSIGN_ASSET and UNDER_MAINTENANCE by CREATE_WORK_ORDER;
 * only AVAILABLE and RETIRED can be switched by hand.
 */
public enum AssetStatus {
    AVAILABLE,
    ASSIGNED,
    UNDER_MAINTENANCE,
    RETIRED
}
