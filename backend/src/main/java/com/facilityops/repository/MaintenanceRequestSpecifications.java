package com.facilityops.repository;

import static com.facilityops.common.SearchSupport.containsIgnoreCase;
import static com.facilityops.common.SearchSupport.hasText;

import com.facilityops.entity.Asset;
import com.facilityops.entity.Building;
import com.facilityops.entity.MaintenanceRequest;
import com.facilityops.entity.Priority;
import com.facilityops.entity.RequestStatus;
import com.facilityops.entity.Room;
import jakarta.persistence.criteria.Join;
import jakarta.persistence.criteria.JoinType;
import jakarta.persistence.criteria.Predicate;
import java.util.ArrayList;
import java.util.List;
import org.springframework.data.jpa.domain.Specification;

public final class MaintenanceRequestSpecifications {

    private MaintenanceRequestSpecifications() {
    }

    /**
     * All filters optional. Text search covers request number, title and description.
     * Room and asset are LEFT joins because a request does not need either.
     */
    public static Specification<MaintenanceRequest> filter(
            Long buildingId, Long roomId, Long assetId, Priority priority, RequestStatus status, String q) {
        return (root, query, cb) -> {
            Join<MaintenanceRequest, Building> building = root.join("building");
            Join<MaintenanceRequest, Room> room = root.join("room", JoinType.LEFT);
            Join<MaintenanceRequest, Asset> asset = root.join("asset", JoinType.LEFT);
            List<Predicate> predicates = new ArrayList<>();
            if (buildingId != null) {
                predicates.add(cb.equal(building.get("buildingId"), buildingId));
            }
            if (roomId != null) {
                predicates.add(cb.equal(room.get("roomId"), roomId));
            }
            if (assetId != null) {
                predicates.add(cb.equal(asset.get("assetId"), assetId));
            }
            if (priority != null) {
                predicates.add(cb.equal(root.get("priority"), priority));
            }
            if (status != null) {
                predicates.add(cb.equal(root.get("status"), status));
            }
            if (hasText(q)) {
                predicates.add(cb.or(
                        containsIgnoreCase(cb, root.<String>get("requestNo"), q),
                        containsIgnoreCase(cb, root.<String>get("title"), q),
                        containsIgnoreCase(cb, root.<String>get("description"), q)));
            }
            return cb.and(predicates.toArray(new Predicate[0]));
        };
    }
}
