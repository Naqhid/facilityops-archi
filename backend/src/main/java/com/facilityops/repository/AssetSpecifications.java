package com.facilityops.repository;

import static com.facilityops.common.SearchSupport.containsIgnoreCase;
import static com.facilityops.common.SearchSupport.hasText;

import com.facilityops.entity.Asset;
import com.facilityops.entity.AssetCategory;
import com.facilityops.entity.AssetStatus;
import com.facilityops.entity.Building;
import com.facilityops.entity.Room;
import jakarta.persistence.criteria.Join;
import jakarta.persistence.criteria.JoinType;
import jakarta.persistence.criteria.Predicate;
import java.util.ArrayList;
import java.util.List;
import org.springframework.data.jpa.domain.Specification;

public final class AssetSpecifications {

    private AssetSpecifications() {
    }

    /**
     * All filters are optional. Text search covers asset code, name and description.
     * The room join is a LEFT join because building-level assets have no room.
     */
    public static Specification<Asset> filter(
            Long buildingId, Long roomId, AssetCategory category, AssetStatus status, String q) {
        return (root, query, cb) -> {
            Join<Asset, Building> building = root.join("building");
            Join<Asset, Room> room = root.join("room", JoinType.LEFT);
            List<Predicate> predicates = new ArrayList<>();
            if (buildingId != null) {
                predicates.add(cb.equal(building.get("buildingId"), buildingId));
            }
            if (roomId != null) {
                predicates.add(cb.equal(room.get("roomId"), roomId));
            }
            if (category != null) {
                predicates.add(cb.equal(root.get("category"), category));
            }
            if (status != null) {
                predicates.add(cb.equal(root.get("status"), status));
            }
            if (hasText(q)) {
                predicates.add(cb.or(
                        containsIgnoreCase(cb, root.<String>get("assetCode"), q),
                        containsIgnoreCase(cb, root.<String>get("name"), q),
                        containsIgnoreCase(cb, root.<String>get("description"), q)));
            }
            return cb.and(predicates.toArray(new Predicate[0]));
        };
    }
}
