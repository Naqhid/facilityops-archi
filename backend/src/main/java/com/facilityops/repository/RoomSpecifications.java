package com.facilityops.repository;

import static com.facilityops.common.SearchSupport.containsIgnoreCase;
import static com.facilityops.common.SearchSupport.hasText;

import com.facilityops.entity.Building;
import com.facilityops.entity.Floor;
import com.facilityops.entity.Room;
import com.facilityops.entity.RoomStatus;
import com.facilityops.entity.RoomType;
import jakarta.persistence.criteria.Join;
import jakarta.persistence.criteria.Predicate;
import java.util.ArrayList;
import java.util.List;
import org.springframework.data.jpa.domain.Specification;

public final class RoomSpecifications {

    private RoomSpecifications() {
    }

    /**
     * All filters are optional. Text search covers room number, floor description,
     * building code and building name.
     */
    public static Specification<Room> filter(
            Long buildingId, Long floorId, RoomType roomType, RoomStatus status, String q) {
        return (root, query, cb) -> {
            Join<Room, Floor> floor = root.join("floor");
            Join<Floor, Building> building = floor.join("building");
            List<Predicate> predicates = new ArrayList<>();
            if (buildingId != null) {
                predicates.add(cb.equal(building.get("buildingId"), buildingId));
            }
            if (floorId != null) {
                predicates.add(cb.equal(floor.get("floorId"), floorId));
            }
            if (roomType != null) {
                predicates.add(cb.equal(root.get("roomType"), roomType));
            }
            if (status != null) {
                predicates.add(cb.equal(root.get("status"), status));
            }
            if (hasText(q)) {
                predicates.add(cb.or(
                        containsIgnoreCase(cb, root.<String>get("roomNumber"), q),
                        containsIgnoreCase(cb, floor.<String>get("description"), q),
                        containsIgnoreCase(cb, building.<String>get("buildingCode"), q),
                        containsIgnoreCase(cb, building.<String>get("name"), q)));
            }
            return cb.and(predicates.toArray(new Predicate[0]));
        };
    }
}
