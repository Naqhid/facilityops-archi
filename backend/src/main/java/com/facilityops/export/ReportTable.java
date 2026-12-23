package com.facilityops.export;

import java.util.List;
import java.util.Map;

/**
 * A report ready to be written to a file. Cell values are String, Number or null:
 * Excel stores numbers as numbers, CSV and PDF write them as text.
 *
 * @param summary label to formatted value, for example "Total cost" to "125000.00"
 * @param note    optional line such as "Showing the first 5000 of 7200 rows"; null when not needed
 */
public record ReportTable(
        String title,
        List<String> headers,
        List<List<Object>> rows,
        Map<String, String> summary,
        String note) {
}
