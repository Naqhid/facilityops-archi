package com.facilityops.repository;

import com.facilityops.dto.report.AssetAssignmentRow;
import com.facilityops.dto.report.AssetRegisterRow;
import com.facilityops.dto.report.BuildingSummaryRow;
import com.facilityops.dto.report.MaintenanceRequestReportRow;
import com.facilityops.dto.report.ReportFilter;
import com.facilityops.dto.report.WorkOrderReportRow;
import com.facilityops.entity.AssignmentStatus;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.sql.Timestamp;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import lombok.RequiredArgsConstructor;
import org.springframework.jdbc.core.namedparam.MapSqlParameterSource;
import org.springframework.jdbc.core.namedparam.NamedParameterJdbcTemplate;
import org.springframework.stereotype.Repository;

/**
 * Report queries, written as plain SQL joins and aggregates over the Phase 2 tables.
 *
 * Safety: SQL text is built only from the fixed fragments below. Every filter value (ids, enum names,
 * dates) travels as a bind parameter, never inside the SQL string. Result order is fixed per report,
 * so paging is stable and there is no user-controlled ORDER BY.
 */
@Repository
@RequiredArgsConstructor
public class ReportRepository {

    private static final String PAGE = " OFFSET :rowOffset ROWS FETCH NEXT :rowLimit ROWS ONLY";

    private final NamedParameterJdbcTemplate jdbc;

    // ================================================================================================
    // Asset register
    // ================================================================================================

    public List<AssetRegisterRow> assetRegister(ReportFilter f, long offset, int limit) {
        Where w = new Where()
                .eq("a.building_id", "buildingId", f.buildingId())
                .eq("a.category", "category", name(f.category()))
                .eq("a.status", "assetStatus", name(f.assetStatus()))
                .dateFrom("a.purchase_date", "from", f.from())
                .dateTo("a.purchase_date", "to", f.to());
        String sql = """
                SELECT a.asset_id, a.asset_code, a.name, a.category, a.status, a.purchase_date, a.cost,
                       b.building_code, b.name AS building_name, r.room_number
                  FROM assets a
                  JOIN buildings b ON b.building_id = a.building_id
                  LEFT JOIN rooms r ON r.room_id = a.room_id
                """ + w.sql() + " ORDER BY a.asset_code" + PAGE;
        return jdbc.query(sql, w.params(offset, limit), (rs, n) -> new AssetRegisterRow(
                rs.getLong("asset_id"), rs.getString("asset_code"), rs.getString("name"),
                rs.getString("category"), rs.getString("status"), rs.getString("building_code"),
                rs.getString("building_name"), rs.getString("room_number"),
                date(rs, "purchase_date"), rs.getBigDecimal("cost")));
    }

    public Map<String, Number> assetRegisterSummary(ReportFilter f) {
        Where w = new Where()
                .eq("a.building_id", "buildingId", f.buildingId())
                .eq("a.category", "category", name(f.category()))
                .eq("a.status", "assetStatus", name(f.assetStatus()))
                .dateFrom("a.purchase_date", "from", f.from())
                .dateTo("a.purchase_date", "to", f.to());
        return summary("""
                SELECT COUNT(*) AS "total", NVL(SUM(a.cost), 0) AS "totalCost"
                  FROM assets a
                """ + w.sql(), w.params());
    }

    // ================================================================================================
    // Asset assignments (building and category refer to the assigned asset)
    // ================================================================================================

    private static Where assignmentWhere(ReportFilter f) {
        Where w = new Where()
                .eq("a.building_id", "buildingId", f.buildingId())
                .eq("a.category", "category", name(f.category()))
                .dateFrom("aa.assigned_date", "from", f.from())
                .dateTo("aa.assigned_date", "to", f.to());
        if (f.assignmentStatus() == AssignmentStatus.ACTIVE) {
            w.raw("aa.return_date IS NULL");
        } else if (f.assignmentStatus() == AssignmentStatus.RETURNED) {
            w.raw("aa.return_date IS NOT NULL");
        }
        return w;
    }

    public List<AssetAssignmentRow> assetAssignments(ReportFilter f, long offset, int limit) {
        Where w = assignmentWhere(f);
        String sql = """
                SELECT aa.assignment_id, a.asset_code, a.name AS asset_name, a.category,
                       e.employee_code, e.full_name AS employee_name, d.name AS department_name,
                       b.building_code, aa.assigned_date, aa.return_date,
                       CASE WHEN aa.return_date IS NULL THEN 'ACTIVE' ELSE 'RETURNED' END AS status,
                       NVL(aa.return_date, TRUNC(SYSDATE)) - aa.assigned_date AS days_held
                  FROM asset_assignments aa
                  JOIN assets a      ON a.asset_id = aa.asset_id
                  JOIN buildings b   ON b.building_id = a.building_id
                  JOIN employees e   ON e.employee_id = aa.employee_id
                  JOIN departments d ON d.department_id = e.department_id
                """ + w.sql() + " ORDER BY aa.assigned_date DESC, aa.assignment_id DESC" + PAGE;
        return jdbc.query(sql, w.params(offset, limit), (rs, n) -> new AssetAssignmentRow(
                rs.getLong("assignment_id"), rs.getString("asset_code"), rs.getString("asset_name"),
                rs.getString("category"), rs.getString("employee_code"), rs.getString("employee_name"),
                rs.getString("department_name"), rs.getString("building_code"),
                date(rs, "assigned_date"), date(rs, "return_date"), rs.getString("status"),
                rs.getLong("days_held")));
    }

    public Map<String, Number> assetAssignmentsSummary(ReportFilter f) {
        Where w = assignmentWhere(f);
        return summary("""
                SELECT COUNT(*) AS "total",
                       NVL(SUM(CASE WHEN aa.return_date IS NULL THEN 1 ELSE 0 END), 0)     AS "active",
                       NVL(SUM(CASE WHEN aa.return_date IS NOT NULL THEN 1 ELSE 0 END), 0) AS "returned"
                  FROM asset_assignments aa
                  JOIN assets a ON a.asset_id = aa.asset_id
                """ + w.sql(), w.params());
    }

    // ================================================================================================
    // Maintenance requests (category refers to the request's asset, so requests without an asset
    // are left out when a category is chosen)
    // ================================================================================================

    private static Where requestWhere(ReportFilter f) {
        return new Where()
                .eq("mr.building_id", "buildingId", f.buildingId())
                .eq("a.category", "category", name(f.category()))
                .eq("mr.priority", "priority", name(f.priority()))
                .eq("mr.status", "requestStatus", name(f.requestStatus()))
                .timestampFrom("mr.created_at", "from", f.from())
                .timestampBefore("mr.created_at", "to", f.to());
    }

    public List<MaintenanceRequestReportRow> maintenanceRequests(ReportFilter f, long offset, int limit) {
        Where w = requestWhere(f);
        String sql = """
                SELECT mr.request_id, mr.request_no, mr.title, mr.priority, mr.status, mr.created_at, mr.resolved_at,
                       b.building_code, r.room_number, a.asset_code, a.category AS asset_category,
                       e.full_name AS requested_by_name, wo.wo_number
                  FROM maintenance_requests mr
                  JOIN buildings b   ON b.building_id = mr.building_id
                  JOIN employees e   ON e.employee_id = mr.requested_by
                  LEFT JOIN rooms r  ON r.room_id = mr.room_id
                  LEFT JOIN assets a ON a.asset_id = mr.asset_id
                  LEFT JOIN work_orders wo ON wo.request_id = mr.request_id
                """ + w.sql() + " ORDER BY mr.created_at DESC, mr.request_id DESC" + PAGE;
        return jdbc.query(sql, w.params(offset, limit), (rs, n) -> new MaintenanceRequestReportRow(
                rs.getLong("request_id"), rs.getString("request_no"), rs.getString("title"),
                rs.getString("building_code"), rs.getString("room_number"), rs.getString("asset_code"),
                rs.getString("asset_category"), rs.getString("priority"), rs.getString("status"),
                rs.getString("requested_by_name"), timestamp(rs, "created_at"), timestamp(rs, "resolved_at"),
                rs.getString("wo_number")));
    }

    public Map<String, Number> maintenanceRequestsSummary(ReportFilter f) {
        Where w = requestWhere(f);
        return summary("""
                SELECT COUNT(*) AS "total",
                       NVL(SUM(CASE WHEN mr.status = 'OPEN' THEN 1 ELSE 0 END), 0)        AS "open",
                       NVL(SUM(CASE WHEN mr.status = 'IN_PROGRESS' THEN 1 ELSE 0 END), 0) AS "inProgress",
                       NVL(SUM(CASE WHEN mr.status = 'RESOLVED' THEN 1 ELSE 0 END), 0)    AS "resolved",
                       NVL(SUM(CASE WHEN mr.status = 'CLOSED' THEN 1 ELSE 0 END), 0)      AS "closed"
                  FROM maintenance_requests mr
                  LEFT JOIN assets a ON a.asset_id = mr.asset_id
                """ + w.sql(), w.params());
    }

    // ================================================================================================
    // Work orders (building, category and priority refer to the maintenance request behind them)
    // ================================================================================================

    private static Where workOrderWhere(ReportFilter f) {
        return new Where()
                .eq("mr.building_id", "buildingId", f.buildingId())
                .eq("a.category", "category", name(f.category()))
                .eq("mr.priority", "priority", name(f.priority()))
                .eq("wo.status", "workOrderStatus", name(f.workOrderStatus()))
                .timestampFrom("wo.created_at", "from", f.from())
                .timestampBefore("wo.created_at", "to", f.to());
    }

    public List<WorkOrderReportRow> workOrders(ReportFilter f, long offset, int limit) {
        Where w = workOrderWhere(f);
        String sql = """
                SELECT wo.work_order_id, wo.wo_number, mr.request_no, mr.title AS request_title, mr.priority,
                       wo.status, wo.scheduled_date, wo.completion_date, wo.cost, wo.created_at,
                       b.building_code, a.asset_code, t.full_name AS technician_name
                  FROM work_orders wo
                  JOIN maintenance_requests mr ON mr.request_id = wo.request_id
                  JOIN buildings b ON b.building_id = mr.building_id
                  JOIN employees t ON t.employee_id = wo.assigned_to
                  LEFT JOIN assets a ON a.asset_id = mr.asset_id
                """ + w.sql() + " ORDER BY wo.created_at DESC, wo.work_order_id DESC" + PAGE;
        return jdbc.query(sql, w.params(offset, limit), (rs, n) -> new WorkOrderReportRow(
                rs.getLong("work_order_id"), rs.getString("wo_number"), rs.getString("request_no"),
                rs.getString("request_title"), rs.getString("building_code"), rs.getString("asset_code"),
                rs.getString("technician_name"), rs.getString("priority"), rs.getString("status"),
                date(rs, "scheduled_date"), date(rs, "completion_date"), rs.getBigDecimal("cost"),
                timestamp(rs, "created_at")));
    }

    public Map<String, Number> workOrdersSummary(ReportFilter f) {
        Where w = workOrderWhere(f);
        return summary("""
                SELECT COUNT(*) AS "total",
                       NVL(SUM(CASE WHEN wo.status = 'COMPLETED' THEN 1 ELSE 0 END), 0) AS "completed",
                       NVL(SUM(wo.cost), 0)                                             AS "totalCost"
                  FROM work_orders wo
                  JOIN maintenance_requests mr ON mr.request_id = wo.request_id
                  LEFT JOIN assets a ON a.asset_id = mr.asset_id
                """ + w.sql(), w.params());
    }

    // ================================================================================================
    // Building and room summary
    // ================================================================================================

    private static final String BUILDING_SUMMARY_SELECT = """
            SELECT b.building_id, b.building_code, b.name AS building_name,
              (SELECT COUNT(*) FROM floors f WHERE f.building_id = b.building_id) AS floor_count,
              (SELECT COUNT(*) FROM rooms r JOIN floors f ON f.floor_id = r.floor_id
                WHERE f.building_id = b.building_id) AS room_count,
              (SELECT NVL(SUM(r.capacity), 0) FROM rooms r JOIN floors f ON f.floor_id = r.floor_id
                WHERE f.building_id = b.building_id) AS capacity,
              (SELECT COUNT(*) FROM assets a WHERE a.building_id = b.building_id) AS asset_count,
              (SELECT COUNT(*) FROM assets a WHERE a.building_id = b.building_id
                  AND a.status = 'AVAILABLE') AS available_assets,
              (SELECT COUNT(*) FROM assets a WHERE a.building_id = b.building_id
                  AND a.status = 'ASSIGNED') AS assigned_assets,
              (SELECT COUNT(*) FROM assets a WHERE a.building_id = b.building_id
                  AND a.status = 'UNDER_MAINTENANCE') AS maintenance_assets,
              (SELECT NVL(SUM(a.cost), 0) FROM assets a WHERE a.building_id = b.building_id
                  AND a.status <> 'RETIRED') AS asset_value,
              (SELECT COUNT(*) FROM maintenance_requests mr WHERE mr.building_id = b.building_id
                  AND mr.status IN ('OPEN', 'IN_PROGRESS')) AS open_requests,
              (SELECT COUNT(*) FROM work_orders wo JOIN maintenance_requests mr ON mr.request_id = wo.request_id
                WHERE mr.building_id = b.building_id AND wo.status IN ('PENDING', 'IN_PROGRESS')) AS active_work_orders
              FROM buildings b
            """;

    public List<BuildingSummaryRow> buildingSummary(ReportFilter f, long offset, int limit) {
        Where w = new Where().eq("b.building_id", "buildingId", f.buildingId());
        String sql = BUILDING_SUMMARY_SELECT + w.sql() + " ORDER BY b.building_code" + PAGE;
        return jdbc.query(sql, w.params(offset, limit), (rs, n) -> new BuildingSummaryRow(
                rs.getLong("building_id"), rs.getString("building_code"), rs.getString("building_name"),
                rs.getLong("floor_count"), rs.getLong("room_count"), rs.getLong("capacity"),
                rs.getLong("asset_count"), rs.getLong("available_assets"), rs.getLong("assigned_assets"),
                rs.getLong("maintenance_assets"), rs.getBigDecimal("asset_value"),
                rs.getLong("open_requests"), rs.getLong("active_work_orders")));
    }

    public Map<String, Number> buildingSummaryTotals(ReportFilter f) {
        Where w = new Where().eq("b.building_id", "buildingId", f.buildingId());
        return summary("""
                SELECT COUNT(*) AS "total",
                       NVL(SUM(room_count), 0)   AS "totalRooms",
                       NVL(SUM(asset_count), 0)  AS "totalAssets",
                       NVL(SUM(asset_value), 0)  AS "totalAssetValue"
                  FROM (""" + BUILDING_SUMMARY_SELECT + w.sql() + ")", w.params());
    }

    // ================================================================================================
    // Helpers
    // ================================================================================================

    private Map<String, Number> summary(String sql, MapSqlParameterSource params) {
        Map<String, Number> result = new LinkedHashMap<>();
        jdbc.queryForMap(sql, params).forEach((key, value) -> result.put(key, (Number) value));
        return result;
    }

    private static String name(Enum<?> value) {
        return value == null ? null : value.name();
    }

    private static LocalDate date(ResultSet rs, String column) throws SQLException {
        java.sql.Date value = rs.getDate(column);
        return value == null ? null : value.toLocalDate();
    }

    private static LocalDateTime timestamp(ResultSet rs, String column) throws SQLException {
        Timestamp value = rs.getTimestamp(column);
        return value == null ? null : value.toLocalDateTime();
    }

    /**
     * Collects optional WHERE conditions. A condition is added only when its value is not null, and the
     * value is always passed as a bind parameter.
     */
    private static final class Where {
        private final List<String> conditions = new ArrayList<>();
        private final MapSqlParameterSource params = new MapSqlParameterSource();

        Where eq(String column, String param, Object value) {
            if (value != null) {
                conditions.add(column + " = :" + param);
                params.addValue(param, value);
            }
            return this;
        }

        /** column >= date (for DATE columns). */
        Where dateFrom(String column, String param, LocalDate value) {
            if (value != null) {
                conditions.add(column + " >= :" + param);
                params.addValue(param, java.sql.Date.valueOf(value));
            }
            return this;
        }

        /** column <= date (for DATE columns). */
        Where dateTo(String column, String param, LocalDate value) {
            if (value != null) {
                conditions.add(column + " <= :" + param);
                params.addValue(param, java.sql.Date.valueOf(value));
            }
            return this;
        }

        /** column on or after the start of that day (for TIMESTAMP columns). */
        Where timestampFrom(String column, String param, LocalDate value) {
            if (value != null) {
                conditions.add(column + " >= :" + param);
                params.addValue(param, Timestamp.valueOf(value.atStartOfDay()));
            }
            return this;
        }

        /** column before the start of the next day, so the whole last day is included (TIMESTAMP columns). */
        Where timestampBefore(String column, String param, LocalDate value) {
            if (value != null) {
                conditions.add(column + " < :" + param);
                params.addValue(param, Timestamp.valueOf(value.plusDays(1).atStartOfDay()));
            }
            return this;
        }

        /** A fixed condition without a value. Only constant text from this class is passed here. */
        void raw(String condition) {
            conditions.add(condition);
        }

        String sql() {
            return conditions.isEmpty() ? "" : " WHERE " + String.join(" AND ", conditions);
        }

        MapSqlParameterSource params() {
            return params;
        }

        MapSqlParameterSource params(long offset, int limit) {
            return params.addValue("rowOffset", offset).addValue("rowLimit", limit);
        }
    }
}
