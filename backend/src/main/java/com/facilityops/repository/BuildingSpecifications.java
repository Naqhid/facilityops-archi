package com.facilityops.repository;

import static com.facilityops.common.SearchSupport.containsIgnoreCase;
import static com.facilityops.common.SearchSupport.hasText;

import com.facilityops.entity.Building;
import org.springframework.data.jpa.domain.Specification;

public final class BuildingSpecifications {

    private BuildingSpecifications() {
    }

    /** Matches the text against building code, name or address. */
    public static Specification<Building> search(String q) {
        return (root, query, cb) -> {
            if (!hasText(q)) {
                return cb.conjunction();
            }
            return cb.or(
                    containsIgnoreCase(cb, root.<String>get("buildingCode"), q),
                    containsIgnoreCase(cb, root.<String>get("name"), q),
                    containsIgnoreCase(cb, root.<String>get("address"), q));
        };
    }
}
