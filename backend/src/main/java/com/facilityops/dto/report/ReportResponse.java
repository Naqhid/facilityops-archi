package com.facilityops.dto.report;

import java.util.List;
import java.util.Map;

/**
 * One page of a report plus totals for the whole filtered result (not just this page).
 * `summary` always has `total` (the number of rows); other keys depend on the report.
 */
public record ReportResponse<T>(
        List<T> content,
        int page,
        int size,
        long totalElements,
        int totalPages,
        Map<String, Number> summary) {

    public static <T> ReportResponse<T> of(List<T> content, int page, int size, Map<String, Number> summary) {
        long total = summary.get("total").longValue();
        int pages = size == 0 ? 0 : (int) ((total + size - 1) / size);
        return new ReportResponse<>(content, page, size, total, pages, summary);
    }
}
