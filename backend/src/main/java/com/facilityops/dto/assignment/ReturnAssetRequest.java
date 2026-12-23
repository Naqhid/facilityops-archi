package com.facilityops.dto.assignment;

import jakarta.validation.constraints.PastOrPresent;
import java.time.LocalDate;

/** Optional body of POST /api/assignments/{id}/return. */
public record ReturnAssetRequest(
        /** Optional. Defaults to today (set by RETURN_ASSET). Cannot be before the assigned date. */
        @PastOrPresent(message = "Return date cannot be in the future")
        LocalDate returnDate) {
}
