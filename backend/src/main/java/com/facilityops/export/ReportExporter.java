package com.facilityops.export;

import java.time.LocalDate;
import org.springframework.stereotype.Component;

/** Turns a ReportTable into a downloadable file in the requested format. */
@Component
public class ReportExporter {

    /** `baseName` is the report slug, for example "asset-register"; the date and extension are appended. */
    public ExportFile export(ExportFormat format, ReportTable table, String baseName) {
        byte[] content = switch (format) {
            case CSV -> CsvExporter.write(table);
            case XLSX -> XlsxExporter.write(table);
            case PDF -> PdfExporter.write(table);
        };
        String fileName = baseName + "-" + LocalDate.now() + "." + format.extension();
        return new ExportFile(content, format.contentType(), fileName);
    }
}
