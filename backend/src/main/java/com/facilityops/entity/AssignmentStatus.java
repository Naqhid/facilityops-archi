package com.facilityops.entity;

/**
 * Not stored in the database. Derived from ASSET_ASSIGNMENTS.RETURN_DATE:
 * ACTIVE when it is NULL, RETURNED otherwise.
 */
public enum AssignmentStatus {
    ACTIVE,
    RETURNED
}
