package com.facilityops.dto.workorder;

import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Digits;
import jakarta.validation.constraints.NotNull;
import java.math.BigDecimal;

/** Body of POST /api/work-orders/{id}/complete. The completion date is set to today by COMPLETE_WORK_ORDER. */
public record WorkOrderCompleteRequest(
        /** Actual cost of the work. */
        @NotNull(message = "Cost is required")
        @DecimalMin(value = "0.00", message = "Cost cannot be negative")
        @Digits(integer = 10, fraction = 2, message = "Cost allows up to 10 digits and 2 decimals")
        BigDecimal cost) {
}
