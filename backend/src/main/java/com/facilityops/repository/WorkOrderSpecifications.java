package com.facilityops.repository;

import static com.facilityops.common.SearchSupport.containsIgnoreCase;
import static com.facilityops.common.SearchSupport.hasText;

import com.facilityops.entity.Employee;
import com.facilityops.entity.MaintenanceRequest;
import com.facilityops.entity.WorkOrder;
import com.facilityops.entity.WorkOrderStatus;
import jakarta.persistence.criteria.Join;
import jakarta.persistence.criteria.Predicate;
import java.util.ArrayList;
import java.util.List;
import org.springframework.data.jpa.domain.Specification;

public final class WorkOrderSpecifications {

    private WorkOrderSpecifications() {
    }

    /**
     * All filters optional. Text search covers work order number, description, request number and
     * title, and the technician's name.
     */
    public static Specification<WorkOrder> filter(
            Long requestId, WorkOrderStatus status, Long technicianId, String q) {
        return (root, query, cb) -> {
            Join<WorkOrder, MaintenanceRequest> request = root.join("request");
            Join<WorkOrder, Employee> technician = root.join("assignedTo");
            List<Predicate> predicates = new ArrayList<>();
            if (requestId != null) {
                predicates.add(cb.equal(request.get("requestId"), requestId));
            }
            if (status != null) {
                predicates.add(cb.equal(root.get("status"), status));
            }
            if (technicianId != null) {
                predicates.add(cb.equal(technician.get("employeeId"), technicianId));
            }
            if (hasText(q)) {
                predicates.add(cb.or(
                        containsIgnoreCase(cb, root.<String>get("woNumber"), q),
                        containsIgnoreCase(cb, root.<String>get("workDescription"), q),
                        containsIgnoreCase(cb, request.<String>get("requestNo"), q),
                        containsIgnoreCase(cb, request.<String>get("title"), q),
                        containsIgnoreCase(cb, technician.<String>get("fullName"), q)));
            }
            return cb.and(predicates.toArray(new Predicate[0]));
        };
    }
}
