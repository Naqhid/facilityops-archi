package com.facilityops.export;

import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.io.UncheckedIOException;
import java.math.BigDecimal;
import java.nio.charset.StandardCharsets;
import java.util.ArrayList;
import java.util.List;
import java.util.zip.ZipEntry;
import java.util.zip.ZipOutputStream;

/**
 * Writes a minimal Excel workbook (.xlsx, Office Open XML) with one sheet and no external library.
 * Row 1 is the bold header, then the data rows; the summary follows after one empty row.
 * Text is stored as inline strings (never evaluated as formulas) and numbers as real numbers.
 */
final class XlsxExporter {

    private static final String XML = "<?xml version=\"1.0\" encoding=\"UTF-8\" standalone=\"yes\"?>\n";
    private static final String MAIN_NS = "http://schemas.openxmlformats.org/spreadsheetml/2006/main";
    private static final String REL_NS = "http://schemas.openxmlformats.org/package/2006/relationships";
    private static final String DOC_REL = "http://schemas.openxmlformats.org/officeDocument/2006/relationships";
    private static final int MAX_COLUMN_WIDTH = 50;

    private XlsxExporter() {
    }

    static byte[] write(ReportTable table) {
        ByteArrayOutputStream bytes = new ByteArrayOutputStream();
        try (ZipOutputStream zip = new ZipOutputStream(bytes, StandardCharsets.UTF_8)) {
            entry(zip, "[Content_Types].xml", XML
                    + "<Types xmlns=\"http://schemas.openxmlformats.org/package/2006/content-types\">"
                    + "<Default Extension=\"rels\" ContentType=\"application/vnd.openxmlformats-package.relationships+xml\"/>"
                    + "<Default Extension=\"xml\" ContentType=\"application/xml\"/>"
                    + "<Override PartName=\"/xl/workbook.xml\" ContentType=\"application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml\"/>"
                    + "<Override PartName=\"/xl/worksheets/sheet1.xml\" ContentType=\"application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml\"/>"
                    + "<Override PartName=\"/xl/styles.xml\" ContentType=\"application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml\"/>"
                    + "</Types>");
            entry(zip, "_rels/.rels", XML
                    + "<Relationships xmlns=\"" + REL_NS + "\">"
                    + "<Relationship Id=\"rId1\" Type=\"" + DOC_REL + "/officeDocument\" Target=\"xl/workbook.xml\"/>"
                    + "</Relationships>");
            entry(zip, "xl/workbook.xml", XML
                    + "<workbook xmlns=\"" + MAIN_NS + "\" xmlns:r=\"" + DOC_REL + "\">"
                    + "<sheets><sheet name=\"Report\" sheetId=\"1\" r:id=\"rId1\"/></sheets>"
                    + "</workbook>");
            entry(zip, "xl/_rels/workbook.xml.rels", XML
                    + "<Relationships xmlns=\"" + REL_NS + "\">"
                    + "<Relationship Id=\"rId1\" Type=\"" + DOC_REL + "/worksheet\" Target=\"worksheets/sheet1.xml\"/>"
                    + "<Relationship Id=\"rId2\" Type=\"" + DOC_REL + "/styles\" Target=\"styles.xml\"/>"
                    + "</Relationships>");
            // Style 0 = normal text, style 1 = bold (header and summary labels).
            entry(zip, "xl/styles.xml", XML
                    + "<styleSheet xmlns=\"" + MAIN_NS + "\">"
                    + "<fonts count=\"2\"><font><sz val=\"11\"/><name val=\"Calibri\"/></font>"
                    + "<font><b/><sz val=\"11\"/><name val=\"Calibri\"/></font></fonts>"
                    + "<fills count=\"2\"><fill><patternFill patternType=\"none\"/></fill>"
                    + "<fill><patternFill patternType=\"gray125\"/></fill></fills>"
                    + "<borders count=\"1\"><border><left/><right/><top/><bottom/><diagonal/></border></borders>"
                    + "<cellStyleXfs count=\"1\"><xf numFmtId=\"0\" fontId=\"0\" fillId=\"0\" borderId=\"0\"/></cellStyleXfs>"
                    + "<cellXfs count=\"2\"><xf numFmtId=\"0\" fontId=\"0\" fillId=\"0\" borderId=\"0\" xfId=\"0\"/>"
                    + "<xf numFmtId=\"0\" fontId=\"1\" fillId=\"0\" borderId=\"0\" xfId=\"0\" applyFont=\"1\"/></cellXfs>"
                    + "</styleSheet>");
            entry(zip, "xl/worksheets/sheet1.xml", sheet(table));
        } catch (IOException ex) {
            throw new UncheckedIOException(ex);
        }
        return bytes.toByteArray();
    }

    private static String sheet(ReportTable table) {
        List<List<Object>> all = new ArrayList<>();
        all.add(new ArrayList<>(table.headers()));
        all.addAll(table.rows());

        StringBuilder xml = new StringBuilder(XML);
        xml.append("<worksheet xmlns=\"").append(MAIN_NS).append("\">");

        xml.append("<cols>");
        for (int c = 0; c < table.headers().size(); c++) {
            xml.append("<col min=\"").append(c + 1).append("\" max=\"").append(c + 1)
                    .append("\" width=\"").append(columnWidth(all, c)).append("\" customWidth=\"1\"/>");
        }
        xml.append("</cols><sheetData>");

        int rowNumber = 1;
        // Header row (bold), then the data rows.
        for (int r = 0; r < all.size(); r++, rowNumber++) {
            appendRow(xml, rowNumber, all.get(r), r == 0 ? 1 : 0);
        }
        if (!table.summary().isEmpty() || table.note() != null) {
            rowNumber++;   // one empty row
            for (var item : table.summary().entrySet()) {
                xml.append("<row r=\"").append(rowNumber).append("\">");
                appendText(xml, 1, rowNumber, item.getKey(), 1);
                appendText(xml, 2, rowNumber, item.getValue(), 0);
                xml.append("</row>");
                rowNumber++;
            }
            if (table.note() != null) {
                xml.append("<row r=\"").append(rowNumber).append("\">");
                appendText(xml, 1, rowNumber, table.note(), 0);
                xml.append("</row>");
            }
        }
        xml.append("</sheetData></worksheet>");
        return xml.toString();
    }

    private static void appendRow(StringBuilder xml, int rowNumber, List<Object> cells, int style) {
        xml.append("<row r=\"").append(rowNumber).append("\">");
        for (int c = 0; c < cells.size(); c++) {
            Object value = cells.get(c);
            if (value == null) {
                continue;   // empty cell
            }
            if (value instanceof Number number && style == 0) {
                String reference = columnName(c + 1) + rowNumber;
                String text = value instanceof BigDecimal decimal ? decimal.toPlainString() : number.toString();
                xml.append("<c r=\"").append(reference).append("\"><v>").append(text).append("</v></c>");
            } else {
                appendText(xml, c + 1, rowNumber, value.toString(), style);
            }
        }
        xml.append("</row>");
    }

    private static void appendText(StringBuilder xml, int column, int row, String text, int style) {
        xml.append("<c r=\"").append(columnName(column)).append(row).append("\" t=\"inlineStr\" s=\"")
                .append(style).append("\"><is><t xml:space=\"preserve\">").append(escape(text)).append("</t></is></c>");
    }

    private static int columnWidth(List<List<Object>> rows, int column) {
        int longest = 8;
        for (List<Object> row : rows) {
            if (column < row.size() && row.get(column) != null) {
                longest = Math.max(longest, row.get(column).toString().length());
            }
        }
        return Math.min(MAX_COLUMN_WIDTH, longest + 2);
    }

    /** 1 -> A, 26 -> Z, 27 -> AA. */
    static String columnName(int column) {
        StringBuilder name = new StringBuilder();
        int n = column;
        while (n > 0) {
            int remainder = (n - 1) % 26;
            name.insert(0, (char) ('A' + remainder));
            n = (n - 1) / 26;
        }
        return name.toString();
    }

    /** Escapes XML special characters and drops characters that are not allowed in XML 1.0. */
    private static String escape(String text) {
        StringBuilder out = new StringBuilder(text.length());
        for (int i = 0; i < text.length(); i++) {
            char ch = text.charAt(i);
            boolean allowed = ch == '\t' || ch == '\n' || ch == '\r' || (ch >= 0x20 && ch <= 0xD7FF) || (ch >= 0xE000 && ch <= 0xFFFD)
                    || Character.isSurrogate(ch);
            if (!allowed) {
                continue;
            }
            switch (ch) {
                case '&' -> out.append("&amp;");
                case '<' -> out.append("&lt;");
                case '>' -> out.append("&gt;");
                case '"' -> out.append("&quot;");
                default -> out.append(ch);
            }
        }
        return out.toString();
    }

    private static void entry(ZipOutputStream zip, String name, String content) throws IOException {
        zip.putNextEntry(new ZipEntry(name));
        zip.write(content.getBytes(StandardCharsets.UTF_8));
        zip.closeEntry();
    }
}
