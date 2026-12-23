package com.facilityops.service;

import com.facilityops.dto.dashboard.DashboardResponse;
import com.facilityops.dto.dashboard.DashboardResponse.LabelCount;
import com.facilityops.dto.dashboard.DashboardResponse.MonthlyActivity;
import com.facilityops.entity.AssetCategory;
import com.facilityops.entity.AssetStatus;
import com.facilityops.entity.Priority;
import com.facilityops.entity.RequestStatus;
import com.facilityops.entity.WorkOrderStatus;
import com.facilityops.repository.DashboardRepository;
import java.time.YearMonth;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class DashboardService {

    static final int MIN_MONTHS = 1;
    static final int MAX_MONTHS = 24;
    private static final int RECENT_ACTIVITY = 10;

    private final DashboardRepository repository;

    /** `months` is clamped to 1..24: the number of calendar months in the activity chart, ending this month. */
    public DashboardResponse load(int months) {
        int span = Math.max(MIN_MONTHS, Math.min(MAX_MONTHS, months));
        YearMonth current = YearMonth.now();
        YearMonth first = current.minusMonths(span - 1L);

        Map<String, Long> requests = repository.requestsCreatedPerMonth(first);
        Map<String, Long> created = repository.workOrdersCreatedPerMonth(first);
        Map<String, Long> completed = repository.workOrdersCompletedPerMonth(first);

        // One entry per month, including months without any activity.
        List<MonthlyActivity> monthly = new ArrayList<>();
        for (YearMonth month = first; !month.isAfter(current); month = month.plusMonths(1)) {
            String key = month.toString();   // yyyy-MM
            monthly.add(new MonthlyActivity(
                    key, requests.getOrDefault(key, 0L), created.getOrDefault(key, 0L), completed.getOrDefault(key, 0L)));
        }

        return new DashboardResponse(
                repository.totals(),
                fill(AssetStatus.values(), repository.assetsByStatus()),
                fill(AssetCategory.values(), repository.assetsByCategory()),
                fill(Priority.values(), repository.requestsByPriority()),
                fill(RequestStatus.values(), repository.requestsByStatus()),
                fill(WorkOrderStatus.values(), repository.workOrdersByStatus()),
                monthly,
                repository.recentActivity(RECENT_ACTIVITY));
    }

    /** Every enum value gets an entry, in declaration order, with 0 when the database has no rows for it. */
    private static List<LabelCount> fill(Enum<?>[] values, Map<String, Long> counts) {
        List<LabelCount> list = new ArrayList<>();
        for (Enum<?> value : values) {
            list.add(new LabelCount(value.name(), counts.getOrDefault(value.name(), 0L)));
        }
        return list;
    }
}
