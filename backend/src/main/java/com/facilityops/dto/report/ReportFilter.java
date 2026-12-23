package com.facilityops.dto.report;

import com.facilityops.entity.AssetCategory;
import com.facilityops.entity.AssetStatus;
import com.facilityops.entity.AssignmentStatus;
import com.facilityops.entity.Priority;
import com.facilityops.entity.RequestStatus;
import com.facilityops.entity.WorkOrderStatus;
import com.facilityops.exception.BusinessRuleException;
import java.time.LocalDate;
import org.springframework.format.annotation.DateTimeFormat;

/**
 * Query parameters shared by all reports. Every parameter is optional and each report uses only the
 * ones that apply to it (see docs/phase9-dashboard-reports.md); the rest are ignored.
 * `from` / `to` are inclusive dates (yyyy-MM-dd) applied to the date column named by each report.
 */
public record ReportFilter(
        Long buildingId,
        AssetCategory category,
        AssetStatus assetStatus,
        AssignmentStatus assignmentStatus,
        Priority priority,
        RequestStatus requestStatus,
        WorkOrderStatus workOrderStatus,
        @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate from,
        @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate to) {

    public ReportFilter validated() {
        if (from != null && to != null && from.isAfter(to)) {
            throw BusinessRuleException.badRequest("The 'from' date cannot be after the 'to' date");
        }
        return this;
    }
}
