package com.facilityops.dto.dashboard;

import java.time.LocalDateTime;
import java.util.List;

/**
 * Everything the dashboard shows, in one response. Counts come straight from the database.
 * Grouped lists contain every possible value (zero counts included) so charts keep a stable shape.
 */
public record DashboardResponse(
        Totals totals,
        List<LabelCount> assetsByStatus,
        List<LabelCount> assetsByCategory,
        List<LabelCount> requestsByPriority,
        List<LabelCount> requestsByStatus,
        List<LabelCount> workOrdersByStatus,
        List<MonthlyActivity> monthlyActivity,
        List<ActivityEntry> recentActivity) {

    public record Totals(
            long buildings,
            long floors,
            long rooms,
            long employees,
            long assets,
            long availableAssets,
            long assignedAssets,
            long assetsUnderMaintenance,
            long openRequests,
            long inProgressWorkOrders,
            long completedWorkOrders) {
    }

    /** `key` is the enum name, for example UNDER_MAINTENANCE; the frontend maps it to a label and colour. */
    public record LabelCount(String key, long count) {
    }

    /** One calendar month. `month` is yyyy-MM. Work orders are counted by creation and completion date. */
    public record MonthlyActivity(String month, long requestsCreated, long workOrdersCreated, long workOrdersCompleted) {
    }

    /** One row of ACTIVITY_LOG. */
    public record ActivityEntry(
            Long activityId,
            String entityType,
            Long entityId,
            String action,
            String description,
            String performedBy,
            LocalDateTime createdAt) {
    }
}
