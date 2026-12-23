package com.facilityops.repository;

import static com.facilityops.common.SearchSupport.containsIgnoreCase;
import static com.facilityops.common.SearchSupport.hasText;

import com.facilityops.entity.Building;
import com.facilityops.entity.Floor;
import jakarta.persistence.criteria.Join;
import jakarta.persistence.criteria.Predicate;
import java.util.ArrayList;
import java.util.List;
import org.springframework.data.jpa.domain.Specification;

public final class FloorSpecifications {

    private FloorSpecifications() {
    }

    /**
     * Optional building filter plus optional text search over floor number, description,
     * building code and building name.
     */
    public static Specification<Floor> filter(Long buildingId, String q) {
        return (root, query, cb) -> {
            Join<Floor, Building> building = root.join("building");
            List<Predicate> predicates = new ArrayList<>();
            if (buildingId != null) {
                predicates.add(cb.equal(building.get("buildingId"), buildingId));
            }
            if (hasText(q)) {
                predicates.add(cb.or(
                        containsIgnoreCase(cb, root.<Integer>get("floorNumber").as(String.class), q),
                        containsIgnoreCase(cb, root.<String>get("description"), q),
                        containsIgnoreCase(cb, building.<String>get("buildingCode"), q),
                        containsIgnoreCase(cb, building.<String>get("name"), q)));
            }
            return cb.and(predicates.toArray(new Predicate[0]));
        };
    }
}
