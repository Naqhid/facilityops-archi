package com.facilityops.export;

import java.io.ByteArrayOutputStream;
import java.math.BigDecimal;
import java.nio.charset.StandardCharsets;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.ArrayList;
import java.util.List;
import java.util.Locale;
import java.util.Map;

/**
 * Writes a landscape A4 PDF containing the report as a text table, without an external library.
 * It uses the standard PDF structure (catalog, page tree, content streams, cross-reference table) and the
 * built-in Helvetica fonts, so nothing is embedded. Text is limited to Latin-1; other characters become "?".
 * Long values are cut with "..." to fit their column. The header row repeats on every page.
 */
final class PdfExporter {

    private static final float PAGE_WIDTH = 842f;    // A4 landscape, in points
    private static final float PAGE_HEIGHT = 595f;
    private static final float MARGIN = 36f;
    private static final float BOTTOM = MARGIN + 18f;   // room left for the page number
    private static final float FONT_SIZE = 8f;
    private static final float TITLE_SIZE = 14f;
    private static final float ROW_HEIGHT = 14f;
    private static final float HEADER_HEIGHT = 18f;
    private static final float CELL_PADDING = 3f;
    private static final float GLYPH_WIDTH = 0.55f;     // average Helvetica glyph width as a share of the font size (a bit high on purpose)
    private static final float USABLE_WIDTH = PAGE_WIDTH - 2 * MARGIN;
    private static final DateTimeFormatter STAMP = DateTimeFormatter.ofPattern("yyyy-MM-dd HH:mm", Locale.ROOT);

    private PdfExporter() {
    }

    static byte[] write(ReportTable table) {
        float[] widths = columnWidths(table);
        return assemble(layout(table, widths));
    }

    // ----- layout: one content stream per page ------------------------------------------------------

    private static List<String> layout(ReportTable table, float[] widths) {
        List<String> pages = new ArrayList<>();
        List<List<Object>> rows = table.rows();
        int index = 0;
        do {
            StringBuilder page = new StringBuilder();
            float y = startPage(page, table, pages.isEmpty());
            y = drawHeader(page, table.headers(), widths, y);
            boolean drewRow = false;
            while (index < rows.size() && (!drewRow || y - ROW_HEIGHT >= BOTTOM)) {
                y = drawRow(page, rows.get(index), widths, y);
                index++;
                drewRow = true;
            }
            pages.add(page.toString());
        } while (index < rows.size());
        return pages;
    }

    private static float startPage(StringBuilder page, ReportTable table, boolean first) {
        float y = PAGE_HEIGHT - MARGIN;
        text(page, "F2", TITLE_SIZE, MARGIN, y - TITLE_SIZE, table.title());
        y -= TITLE_SIZE + 6;
        if (first) {
            text(page, "F1", FONT_SIZE, MARGIN, y - FONT_SIZE, "Generated " + LocalDateTime.now().format(STAMP));
            y -= 12;
            if (!table.summary().isEmpty()) {
                StringBuilder line = new StringBuilder();
                for (Map.Entry<String, String> item : table.summary().entrySet()) {
                    if (line.length() > 0) {
                        line.append("   |   ");
                    }
                    line.append(item.getKey()).append(": ").append(item.getValue());
                }
                text(page, "F1", FONT_SIZE, MARGIN, y - FONT_SIZE, fit(line.toString(), USABLE_WIDTH));
                y -= 12;
            }
            if (table.note() != null) {
                text(page, "F1", FONT_SIZE, MARGIN, y - FONT_SIZE, fit(table.note(), USABLE_WIDTH));
                y -= 12;
            }
        }
        return y - 6;
    }

    private static float drawHeader(StringBuilder page, List<String> headers, float[] widths, float y) {
        // light grey-blue band behind the header, then back to black text
        page.append("0.89 0.91 0.96 rg\n")
                .append(num(MARGIN)).append(' ').append(num(y - HEADER_HEIGHT)).append(' ')
                .append(num(USABLE_WIDTH)).append(' ').append(num(HEADER_HEIGHT)).append(" re f\n")
                .append("0 g\n");
        float x = MARGIN;
        for (int c = 0; c < headers.size(); c++) {
            text(page, "F2", FONT_SIZE, x + CELL_PADDING, y - HEADER_HEIGHT + 6, fit(headers.get(c), widths[c]));
            x += widths[c];
        }
        return y - HEADER_HEIGHT;
    }

    private static float drawRow(StringBuilder page, List<Object> cells, float[] widths, float y) {
        float x = MARGIN;
        for (int c = 0; c < widths.length; c++) {
            Object value = c < cells.size() ? cells.get(c) : null;
            text(page, "F1", FONT_SIZE, x + CELL_PADDING, y - ROW_HEIGHT + 4, fit(stringOf(value), widths[c]));
            x += widths[c];
        }
        float lineY = y - ROW_HEIGHT;
        page.append("0.85 G 0.4 w ")
                .append(num(MARGIN)).append(' ').append(num(lineY)).append(" m ")
                .append(num(MARGIN + USABLE_WIDTH)).append(' ').append(num(lineY)).append(" l S\n");
        return lineY;
    }

    /** Column widths in proportion to the longest value (header included, 6 to 30 characters). */
    private static float[] columnWidths(ReportTable table) {
        int columns = table.headers().size();
        float[] weights = new float[columns];
        float total = 0;
        for (int c = 0; c < columns; c++) {
            int longest = table.headers().get(c).length();
            int sample = Math.min(table.rows().size(), 200);
            for (int r = 0; r < sample; r++) {
                List<Object> row = table.rows().get(r);
                if (c < row.size()) {
                    longest = Math.max(longest, stringOf(row.get(c)).length());
                }
            }
            weights[c] = Math.max(6, Math.min(30, longest));
            total += weights[c];
        }
        float[] widths = new float[columns];
        for (int c = 0; c < columns; c++) {
            widths[c] = USABLE_WIDTH * weights[c] / total;
        }
        return widths;
    }

    // ----- PDF objects --------------------------------------------------------------------------------

    private static byte[] assemble(List<String> contents) {
        int pageCount = contents.size();
        int objectCount = 4 + 2 * pageCount;   // 1 catalog, 2 page tree, 3-4 fonts, then a page and a stream per page
        List<Integer> offsets = new ArrayList<>();
        ByteArrayOutputStream out = new ByteArrayOutputStream();

        write(out, "%PDF-1.4\n");

        offsets.add(out.size());
        write(out, "1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n");

        StringBuilder kids = new StringBuilder();
        for (int p = 0; p < pageCount; p++) {
            kids.append(5 + 2 * p).append(" 0 R ");
        }
        offsets.add(out.size());
        write(out, "2 0 obj\n<< /Type /Pages /Kids [" + kids + "] /Count " + pageCount + " >>\nendobj\n");

        offsets.add(out.size());
        write(out, "3 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>\nendobj\n");
        offsets.add(out.size());
        write(out, "4 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>\nendobj\n");

        for (int p = 0; p < pageCount; p++) {
            int pageObject = 5 + 2 * p;
            int streamObject = pageObject + 1;
            StringBuilder content = new StringBuilder(contents.get(p));
            text(content, "F1", FONT_SIZE, PAGE_WIDTH - MARGIN - 60, MARGIN - 6, "Page " + (p + 1) + " of " + pageCount);
            byte[] stream = content.toString().getBytes(StandardCharsets.ISO_8859_1);

            offsets.add(out.size());
            write(out, pageObject + " 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 " + num(PAGE_WIDTH) + " "
                    + num(PAGE_HEIGHT) + "] /Resources << /Font << /F1 3 0 R /F2 4 0 R >> >> /Contents "
                    + streamObject + " 0 R >>\nendobj\n");

            offsets.add(out.size());
            write(out, streamObject + " 0 obj\n<< /Length " + stream.length + " >>\nstream\n");
            out.writeBytes(stream);
            write(out, "\nendstream\nendobj\n");
        }

        int xrefOffset = out.size();
        StringBuilder xref = new StringBuilder("xref\n0 " + (objectCount + 1) + "\n0000000000 65535 f \n");
        for (int offset : offsets) {
            xref.append(String.format(Locale.ROOT, "%010d 00000 n \n", offset));
        }
        xref.append("trailer\n<< /Size ").append(objectCount + 1).append(" /Root 1 0 R >>\nstartxref\n")
                .append(xrefOffset).append("\n%%EOF\n");
        write(out, xref.toString());
        return out.toByteArray();
    }

    // ----- helpers --------------------------------------------------------------------------------------

    private static void text(StringBuilder page, String font, float size, float x, float y, String value) {
        page.append("BT /").append(font).append(' ').append(num(size)).append(" Tf 1 0 0 1 ")
                .append(num(x)).append(' ').append(num(y)).append(" Tm (").append(escape(value)).append(") Tj ET\n");
    }

    /** Cuts the text with "..." when it would not fit into `width` points. */
    private static String fit(String value, float width) {
        int maxChars = (int) ((width - 2 * CELL_PADDING) / (FONT_SIZE * GLYPH_WIDTH));
        if (value.length() <= maxChars) {
            return value;
        }
        return maxChars <= 3 ? value.substring(0, Math.max(0, maxChars)) : value.substring(0, maxChars - 3) + "...";
    }

    private static String stringOf(Object value) {
        if (value == null) {
            return "";
        }
        return value instanceof BigDecimal decimal ? decimal.toPlainString() : value.toString();
    }

    /** Escapes the characters that end or start a PDF string and replaces what Latin-1 cannot show. */
    private static String escape(String value) {
        StringBuilder out = new StringBuilder(value.length());
        for (int i = 0; i < value.length(); i++) {
            char ch = value.charAt(i);
            if (ch < 32 || ch == 127) {
                out.append(' ');
            } else if (ch > 255) {
                out.append('?');
            } else if (ch == '\\' || ch == '(' || ch == ')') {
                out.append('\\').append(ch);
            } else {
                out.append(ch);
            }
        }
        return out.toString();
    }

    /** Number without exponent or locale-specific separators, as PDF requires. */
    private static String num(float value) {
        return String.format(Locale.ROOT, "%.2f", value);
    }

    private static void write(ByteArrayOutputStream out, String value) {
        out.writeBytes(value.getBytes(StandardCharsets.ISO_8859_1));
    }
}
