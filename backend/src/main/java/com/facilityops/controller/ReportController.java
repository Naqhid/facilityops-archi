package com.facilityops.controller;

import com.facilityops.dto.report.AssetAssignmentRow;
import com.facilityops.dto.report.AssetRegisterRow;
import com.facilityops.dto.report.BuildingSummaryRow;
import com.facilityops.dto.report.MaintenanceRequestReportRow;
import com.facilityops.dto.report.ReportFilter;
import com.facilityops.dto.report.ReportResponse;
import com.facilityops.dto.report.ReportType;
import com.facilityops.dto.report.WorkOrderReportRow;
import com.facilityops.export.ExportFile;
import com.facilityops.export.ExportFormat;
import com.facilityops.service.ReportService;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Pageable;
import org.springframework.data.web.PageableDefault;
import org.springframework.http.CacheControl;
import org.springframework.http.ContentDisposition;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.ModelAttribute;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

/**
 * Read-only reports. Any signed-in user can read them.
 * Filters are optional query parameters (see ReportFilter). Reports use a fixed sort order, so only
 * `page` and `size` apply for paging.
 */
@RestController
@RequestMapping("/api/reports")
@RequiredArgsConstructor
public class ReportController {

    private final ReportService service;

    /** buildingId, category, assetStatus, from, to (purchase date) */
    @GetMapping("/asset-register")
    public ReportResponse<AssetRegisterRow> assetRegister(
            @ModelAttribute ReportFilter filter, @PageableDefault(size = 20) Pageable pageable) {
        return service.assetRegister(filter, pageable);
    }

    /** buildingId, category, assignmentStatus, from, to (assignment date) */
    @GetMapping("/asset-assignments")
    public ReportResponse<AssetAssignmentRow> assetAssignments(
            @ModelAttribute ReportFilter filter, @PageableDefault(size = 20) Pageable pageable) {
        return service.assetAssignments(filter, pageable);
    }

    /** buildingId, category, priority, requestStatus, from, to (reported date) */
    @GetMapping("/maintenance-requests")
    public ReportResponse<MaintenanceRequestReportRow> maintenanceRequests(
            @ModelAttribute ReportFilter filter, @PageableDefault(size = 20) Pageable pageable) {
        return service.maintenanceRequests(filter, pageable);
    }

    /** buildingId, category, priority, workOrderStatus, from, to (creation date) */
    @GetMapping("/work-orders")
    public ReportResponse<WorkOrderReportRow> workOrders(
            @ModelAttribute ReportFilter filter, @PageableDefault(size = 20) Pageable pageable) {
        return service.workOrders(filter, pageable);
    }

    /** buildingId */
    @GetMapping("/building-summary")
    public ReportResponse<BuildingSummaryRow> buildingSummary(
            @ModelAttribute ReportFilter filter, @PageableDefault(size = 20) Pageable pageable) {
        return service.buildingSummary(filter, pageable);
    }

    /**
     * GET /api/reports/{asset-register|asset-assignments|maintenance-requests|work-orders|building-summary}/export
     * ?format=csv|xlsx|pdf plus the same filters as the report. Exports up to 5000 rows.
     */
    @GetMapping("/{type}/export")
    public ResponseEntity<byte[]> export(
            @PathVariable String type, @RequestParam String format, @ModelAttribute ReportFilter filter) {
        ExportFile file = service.export(ReportType.fromSlug(type), ExportFormat.parse(format), filter);
        return ResponseEntity.ok()
                .contentType(MediaType.parseMediaType(file.contentType()))
                .header(HttpHeaders.CONTENT_DISPOSITION,
                        ContentDisposition.attachment().filename(file.fileName()).build().toString())
                .cacheControl(CacheControl.noStore())
                .body(file.content());
    }
}
