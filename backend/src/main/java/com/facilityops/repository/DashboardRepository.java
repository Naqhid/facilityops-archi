package com.facilityops.repository;

import com.facilityops.dto.dashboard.DashboardResponse.ActivityEntry;
import com.facilityops.dto.dashboard.DashboardResponse.Totals;
import java.sql.Date;
import java.sql.Timestamp;
import java.time.LocalDate;
import java.time.YearMonth;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import lombok.RequiredArgsConstructor;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Repository;

/**
 * Aggregate queries for the dashboard, written as plain SQL. Aggregates over several tables are
 * cheaper this way than loading entities. No user input is placed in any SQL text.
 */
@Repository
@RequiredArgsConstructor
public class DashboardRepository {

    private final JdbcTemplate jdbc;

    /** All headline numbers in a single round trip. */
    public Totals totals() {
        return jdbc.queryForObject("""
                SELECT
                  (SELECT COUNT(*) FROM buildings)                                            AS buildings,
                  (SELECT COUNT(*) FROM floors)                                               AS floors,
                  (SELECT COUNT(*) FROM rooms)                                                AS rooms,
                  (SELECT COUNT(*) FROM employees)                                            AS employees,
                  (SELECT COUNT(*) FROM assets)                                               AS assets,
                  (SELECT COUNT(*) FROM assets WHERE status = 'AVAILABLE')                    AS available_assets,
                  (SELECT COUNT(*) FROM assets WHERE status = 'ASSIGNED')                     AS assigned_assets,
                  (SELECT COUNT(*) FROM assets WHERE status = 'UNDER_MAINTENANCE')            AS maintenance_assets,
                  (SELECT COUNT(*) FROM maintenance_requests WHERE status = 'OPEN')           AS open_requests,
                  (SELECT COUNT(*) FROM work_orders WHERE status = 'IN_PROGRESS')             AS in_progress_work_orders,
                  (SELECT COUNT(*) FROM work_orders WHERE status = 'COMPLETED')               AS completed_work_orders
                FROM dual
                """,
                (rs, rowNum) -> new Totals(
                        rs.getLong("buildings"), rs.getLong("floors"), rs.getLong("rooms"), rs.getLong("employees"),
                        rs.getLong("assets"), rs.getLong("available_assets"), rs.getLong("assigned_assets"),
                        rs.getLong("maintenance_assets"), rs.getLong("open_requests"),
                        rs.getLong("in_progress_work_orders"), rs.getLong("completed_work_orders")));
    }

    public Map<String, Long> assetsByStatus() {
        return grouped("SELECT status AS grp, COUNT(*) AS cnt FROM assets GROUP BY status");
    }

    public Map<String, Long> assetsByCategory() {
        return grouped("SELECT category AS grp, COUNT(*) AS cnt FROM assets GROUP BY category");
    }

    public Map<String, Long> requestsByPriority() {
        return grouped("SELECT priority AS grp, COUNT(*) AS cnt FROM maintenance_requests GROUP BY priority");
    }

    public Map<String, Long> requestsByStatus() {
        return grouped("SELECT status AS grp, COUNT(*) AS cnt FROM maintenance_requests GROUP BY status");
    }

    public Map<String, Long> workOrdersByStatus() {
        return grouped("SELECT status AS grp, COUNT(*) AS cnt FROM work_orders GROUP BY status");
    }

    /** Maintenance requests created per month since `firstMonth` (key yyyy-MM). */
    public Map<String, Long> requestsCreatedPerMonth(YearMonth firstMonth) {
        return grouped("""
                SELECT TO_CHAR(created_at, 'YYYY-MM') AS grp, COUNT(*) AS cnt
                  FROM maintenance_requests
                 WHERE created_at >= ?
                 GROUP BY TO_CHAR(created_at, 'YYYY-MM')
                """, startOf(firstMonth));
    }

    /** Work orders created per month since `firstMonth`. */
    public Map<String, Long> workOrdersCreatedPerMonth(YearMonth firstMonth) {
        return grouped("""
                SELECT TO_CHAR(created_at, 'YYYY-MM') AS grp, COUNT(*) AS cnt
                  FROM work_orders
                 WHERE created_at >= ?
                 GROUP BY TO_CHAR(created_at, 'YYYY-MM')
                """, startOf(firstMonth));
    }

    /** Work orders completed per month since `firstMonth`, by COMPLETION_DATE. */
    public Map<String, Long> workOrdersCompletedPerMonth(YearMonth firstMonth) {
        return grouped("""
                SELECT TO_CHAR(completion_date, 'YYYY-MM') AS grp, COUNT(*) AS cnt
                  FROM work_orders
                 WHERE completion_date >= ?
                 GROUP BY TO_CHAR(completion_date, 'YYYY-MM')
                """, Date.valueOf(firstMonth.atDay(1)));
    }

    public List<ActivityEntry> recentActivity(int limit) {
        return jdbc.query("""
                SELECT activity_id, entity_type, entity_id, action, description, performed_by, created_at
                  FROM activity_log
                 ORDER BY created_at DESC, activity_id DESC
                 FETCH FIRST ? ROWS ONLY
                """,
                (rs, rowNum) -> new ActivityEntry(
                        rs.getLong("activity_id"),
                        rs.getString("entity_type"),
                        rs.getObject("entity_id") == null ? null : rs.getLong("entity_id"),
                        rs.getString("action"),
                        rs.getString("description"),
                        rs.getString("performed_by"),
                        rs.getTimestamp("created_at").toLocalDateTime()),
                limit);
    }

    private Map<String, Long> grouped(String sql, Object... args) {
        Map<String, Long> result = new HashMap<>();
        jdbc.query(sql, rs -> {
            result.put(rs.getString("grp"), rs.getLong("cnt"));
        }, args);
        return result;
    }

    private static Timestamp startOf(YearMonth month) {
        LocalDate first = month.atDay(1);
        return Timestamp.valueOf(first.atStartOfDay());
    }
}
