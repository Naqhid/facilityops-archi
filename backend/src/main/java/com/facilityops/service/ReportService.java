package com.facilityops.service;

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
import com.facilityops.export.ReportExporter;
import com.facilityops.export.ReportTable;
import com.facilityops.repository.ReportRepository;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.function.Function;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * The five reports. Each report has a paged JSON form (for the screen) and an export form (CSV, Excel,
 * PDF) that reads up to MAX_EXPORT_ROWS rows with the same filters.
 */
@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class ReportService {

    /** Upper bound for one export file. A note in the file says when more rows exist. */
    static final int MAX_EXPORT_ROWS = 5000;

    private static final DateTimeFormatter DATE_TIME = DateTimeFormatter.ofPattern("yyyy-MM-dd HH:mm", Locale.ROOT);

    private final ReportRepository repository;
    private final ReportExporter exporter;

    // ----- paged reports (JSON) ----------------------------------------------------------------------

    public ReportResponse<AssetRegisterRow> assetRegister(ReportFilter filter, Pageable pageable) {
        return page(filter, pageable, repository::assetRegister, repository::assetRegisterSummary);
    }

    public ReportResponse<AssetAssignmentRow> assetAssignments(ReportFilter filter, Pageable pageable) {
        return page(filter, pageable, repository::assetAssignments, repository::assetAssignmentsSummary);
    }

    public ReportResponse<MaintenanceRequestReportRow> maintenanceRequests(ReportFilter filter, Pageable pageable) {
        return page(filter, pageable, repository::maintenanceRequests, repository::maintenanceRequestsSummary);
    }

    public ReportResponse<WorkOrderReportRow> workOrders(ReportFilter filter, Pageable pageable) {
        return page(filter, pageable, repository::workOrders, repository::workOrdersSummary);
    }

    public ReportResponse<BuildingSummaryRow> buildingSummary(ReportFilter filter, Pageable pageable) {
        return page(filter, pageable, repository::buildingSummary, repository::buildingSummaryTotals);
    }

    /** Rows of the requested page, plus the totals of the whole filtered result. */
    private <T> ReportResponse<T> page(
            ReportFilter filter, Pageable pageable, RowQuery<T> rows, Function<ReportFilter, Map<String, Number>> totals) {
        ReportFilter checked = filter.validated();
        Map<String, Number> summary = totals.apply(checked);
        List<T> content = summary.get("total").longValue() == 0
                ? List.of()
                : rows.find(checked, pageable.getOffset(), pageable.getPageSize());
        return ReportResponse.of(content, pageable.getPageNumber(), pageable.getPageSize(), summary);
    }

    @FunctionalInterface
    private interface RowQuery<T> {
        List<T> find(ReportFilter filter, long offset, int limit);
    }

    // ----- export ------------------------------------------------------------------------------------

    public ExportFile export(ReportType type, ExportFormat format, ReportFilter filter) {
        ReportFilter checked = filter.validated();
        ReportTable table = switch (type) {
            case ASSET_REGISTER -> table(type, checked, repository::assetRegister, repository::assetRegisterSummary,
                    List.of("Asset code", "Name", "Category", "Status", "Building", "Room", "Purchase date", "Cost"),
                    (AssetRegisterRow r) -> cells(r.assetCode(), r.name(), humanize(r.category()), humanize(r.status()),
                            r.buildingCode() + " - " + r.buildingName(), r.roomNumber(), r.purchaseDate(), r.cost()));
            case ASSET_ASSIGNMENTS -> table(type, checked, repository::assetAssignments,
                    repository::assetAssignmentsSummary,
                    List.of("Asset code", "Asset", "Category", "Employee code", "Employee", "Department", "Building",
                            "Assigned", "Returned", "Days held", "Status"),
                    (AssetAssignmentRow r) -> cells(r.assetCode(), r.assetName(), humanize(r.category()), r.employeeCode(),
                            r.employeeName(), r.departmentName(), r.buildingCode(), r.assignedDate(), r.returnDate(),
                            r.daysHeld(), humanize(r.status())));
            case MAINTENANCE_REQUESTS -> table(type, checked, repository::maintenanceRequests,
                    repository::maintenanceRequestsSummary,
                    List.of("Request", "Title", "Building", "Room", "Asset", "Asset category", "Priority", "Status",
                            "Reported by", "Reported on", "Resolved on", "Work order"),
                    (MaintenanceRequestReportRow r) -> cells(r.requestNo(), r.title(), r.buildingCode(), r.roomNumber(),
                            r.assetCode(), humanize(r.assetCategory()), humanize(r.priority()), humanize(r.status()),
                            r.requestedByName(), dateTime(r.createdAt()), dateTime(r.resolvedAt()), r.woNumber()));
            case WORK_ORDERS -> table(type, checked, repository::workOrders, repository::workOrdersSummary,
                    List.of("Work order", "Request", "Title", "Building", "Asset", "Technician", "Priority", "Status",
                            "Scheduled", "Completed", "Actual cost", "Created"),
                    (WorkOrderReportRow r) -> cells(r.woNumber(), r.requestNo(), r.requestTitle(), r.buildingCode(),
                            r.assetCode(), r.technicianName(), humanize(r.priority()), humanize(r.status()),
                            r.scheduledDate(), r.completionDate(), r.cost(), dateTime(r.createdAt())));
            case BUILDING_SUMMARY -> table(type, checked, repository::buildingSummary, repository::buildingSummaryTotals,
                    List.of("Code", "Building", "Floors", "Rooms", "Capacity", "Assets", "Available", "Assigned",
                            "Under maintenance", "Asset value", "Open requests", "Active work orders"),
                    (BuildingSummaryRow r) -> cells(r.buildingCode(), r.buildingName(), r.floors(), r.rooms(), r.capacity(),
                            r.assets(), r.availableAssets(), r.assignedAssets(), r.assetsUnderMaintenance(), r.assetValue(),
                            r.openRequests(), r.activeWorkOrders()));
        };
        return exporter.export(format, table, type.slug());
    }

    /** Reads up to MAX_EXPORT_ROWS rows and the totals, and lays them out as a ReportTable. */
    private <T> ReportTable table(
            ReportType type, ReportFilter filter, RowQuery<T> rows, Function<ReportFilter, Map<String, Number>> totals,
            List<String> headers, Function<T, List<Object>> toCells) {
        Map<String, Number> summary = totals.apply(filter);
        long total = summary.get("total").longValue();
        List<List<Object>> body = new ArrayList<>();
        if (total > 0) {
            rows.find(filter, 0, MAX_EXPORT_ROWS).forEach(row -> body.add(toCells.apply(row)));
        }
        String note = total > MAX_EXPORT_ROWS
                ? "Showing the first " + MAX_EXPORT_ROWS + " of " + total + " rows. Narrow the filters to export the rest."
                : null;
        return new ReportTable(type.title(), headers, body, summaryLabels(summary), note);
    }

    // ----- value formatting ----------------------------------------------------------------------------

    /** Keeps Strings and Numbers as they are (Excel stores numbers as numbers) and writes dates as text. */
    private static List<Object> cells(Object... values) {
        List<Object> row = new ArrayList<>(values.length);
        Arrays.stream(values).forEach(value -> row.add(value instanceof LocalDate date ? date.toString() : value));
        return row;
    }

    private static String dateTime(LocalDateTime value) {
        return value == null ? null : value.format(DATE_TIME);
    }

    /** UNDER_MAINTENANCE becomes "Under maintenance"; null stays null. */
    private static String humanize(String value) {
        if (value == null) {
            return null;
        }
        String lower = value.replace('_', ' ').toLowerCase(Locale.ROOT);
        return Character.toUpperCase(lower.charAt(0)) + lower.substring(1);
    }

    /** totalCost becomes "Total cost"; BigDecimal values are written without an exponent. */
    private static Map<String, String> summaryLabels(Map<String, Number> summary) {
        Map<String, String> labels = new LinkedHashMap<>();
        summary.forEach((key, value) -> {
            String spaced = key.replaceAll("([A-Z])", " $1").toLowerCase(Locale.ROOT);
            String label = Character.toUpperCase(spaced.charAt(0)) + spaced.substring(1);
            labels.put(label, value instanceof BigDecimal decimal ? decimal.stripTrailingZeros().toPlainString() : value.toString());
        });
        return labels;
    }
}
