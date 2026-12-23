package com.facilityops.dto.report;

import com.facilityops.exception.BusinessRuleException;
import org.springframework.http.HttpStatus;

/** The five reports. `slug` is the URL segment: /api/reports/{slug} and /api/reports/{slug}/export. */
public enum ReportType {
    ASSET_REGISTER("asset-register", "Asset Register"),
    ASSET_ASSIGNMENTS("asset-assignments", "Asset Assignment Report"),
    MAINTENANCE_REQUESTS("maintenance-requests", "Maintenance Request Report"),
    WORK_ORDERS("work-orders", "Work Order Report"),
    BUILDING_SUMMARY("building-summary", "Building and Room Summary");

    private final String slug;
    private final String title;

    ReportType(String slug, String title) {
        this.slug = slug;
        this.title = title;
    }

    public String slug() {
        return slug;
    }

    public String title() {
        return title;
    }

    public static ReportType fromSlug(String value) {
        for (ReportType type : values()) {
            if (type.slug.equals(value)) {
                return type;
            }
        }
        throw new BusinessRuleException(HttpStatus.NOT_FOUND, "Unknown report: " + value);
    }
}
