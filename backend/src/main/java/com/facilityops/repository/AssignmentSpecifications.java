package com.facilityops.repository;

import static com.facilityops.common.SearchSupport.containsIgnoreCase;
import static com.facilityops.common.SearchSupport.hasText;

import com.facilityops.entity.Asset;
import com.facilityops.entity.AssetAssignment;
import com.facilityops.entity.AssignmentStatus;
import com.facilityops.entity.Employee;
import jakarta.persistence.criteria.Join;
import jakarta.persistence.criteria.Predicate;
import java.util.ArrayList;
import java.util.List;
import org.springframework.data.jpa.domain.Specification;

public final class AssignmentSpecifications {

    private AssignmentSpecifications() {
    }

    /**
     * All filters optional. ACTIVE means return_date IS NULL, RETURNED means it is set.
     * Text search covers asset code and name, employee code and name.
     */
    public static Specification<AssetAssignment> filter(
            Long employeeId, Long assetId, AssignmentStatus status, String q) {
        return (root, query, cb) -> {
            Join<AssetAssignment, Asset> asset = root.join("asset");
            Join<AssetAssignment, Employee> employee = root.join("employee");
            List<Predicate> predicates = new ArrayList<>();
            if (employeeId != null) {
                predicates.add(cb.equal(employee.get("employeeId"), employeeId));
            }
            if (assetId != null) {
                predicates.add(cb.equal(asset.get("assetId"), assetId));
            }
            if (status == AssignmentStatus.ACTIVE) {
                predicates.add(cb.isNull(root.get("returnDate")));
            } else if (status == AssignmentStatus.RETURNED) {
                predicates.add(cb.isNotNull(root.get("returnDate")));
            }
            if (hasText(q)) {
                predicates.add(cb.or(
                        containsIgnoreCase(cb, asset.<String>get("assetCode"), q),
                        containsIgnoreCase(cb, asset.<String>get("name"), q),
                        containsIgnoreCase(cb, employee.<String>get("employeeCode"), q),
                        containsIgnoreCase(cb, employee.<String>get("fullName"), q)));
            }
            return cb.and(predicates.toArray(new Predicate[0]));
        };
    }
}
