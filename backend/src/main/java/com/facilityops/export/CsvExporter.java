package com.facilityops.export;

import java.nio.charset.StandardCharsets;
import java.util.List;

/**
 * Writes RFC 4180 CSV: comma separated, CRLF line ends, values with commas, quotes or line breaks in
 * double quotes. A UTF-8 byte order mark is written first so Excel reads accented characters correctly.
 */
final class CsvExporter {

    private static final String LINE_END = "\r\n";

    private CsvExporter() {
    }

    static byte[] write(ReportTable table) {
        StringBuilder out = new StringBuilder("\uFEFF");
        appendLine(out, table.headers().stream().map(h -> (Object) h).toList());
        for (List<Object> row : table.rows()) {
            appendLine(out, row);
        }
        return out.toString().getBytes(StandardCharsets.UTF_8);
    }

    private static void appendLine(StringBuilder out, List<Object> cells) {
        for (int i = 0; i < cells.size(); i++) {
            if (i > 0) {
                out.append(',');
            }
            out.append(escape(cells.get(i)));
        }
        out.append(LINE_END);
    }

    private static String escape(Object value) {
        if (value == null) {
            return "";
        }
        String text = value instanceof java.math.BigDecimal decimal ? decimal.toPlainString() : value.toString();
        // Spreadsheet formula injection: text that starts with = + - @ would run as a formula in Excel.
        if (value instanceof String && !text.isEmpty() && "=+-@\t\r".indexOf(text.charAt(0)) >= 0) {
            text = "'" + text;
        }
        if (text.contains(",") || text.contains("\"") || text.contains("\n") || text.contains("\r")) {
            return "\"" + text.replace("\"", "\"\"") + "\"";
        }
        return text;
    }
}
