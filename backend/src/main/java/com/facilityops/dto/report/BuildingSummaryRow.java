package com.facilityops.dto.report;

import java.math.BigDecimal;

/**
 * One building. assetValue is the purchase cost of assets that are not retired.
 * openRequests counts OPEN and IN_PROGRESS requests; activeWorkOrders counts PENDING and IN_PROGRESS ones.
 */
public record BuildingSummaryRow(
        Long buildingId,
        String buildingCode,
        String buildingName,
        long floors,
        long rooms,
        long capacity,
        long assets,
        long availableAssets,
        long assignedAssets,
        long assetsUnderMaintenance,
        BigDecimal assetValue,
        long openRequests,
        long activeWorkOrders) {
}
