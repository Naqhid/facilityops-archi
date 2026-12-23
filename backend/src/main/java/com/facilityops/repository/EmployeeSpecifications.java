package com.facilityops.repository;

import static com.facilityops.common.SearchSupport.containsIgnoreCase;
import static com.facilityops.common.SearchSupport.hasText;

import com.facilityops.entity.Department;
import com.facilityops.entity.Employee;
import com.facilityops.entity.EmployeeStatus;
import jakarta.persistence.criteria.Join;
import jakarta.persistence.criteria.Predicate;
import java.util.ArrayList;
import java.util.List;
import org.springframework.data.jpa.domain.Specification;

public final class EmployeeSpecifications {

    private EmployeeSpecifications() {
    }

    /** All filters optional. Text search covers code, name, email, designation and department name. */
    public static Specification<Employee> filter(Long departmentId, EmployeeStatus status, String q) {
        return (root, query, cb) -> {
            Join<Employee, Department> department = root.join("department");
            List<Predicate> predicates = new ArrayList<>();
            if (departmentId != null) {
                predicates.add(cb.equal(department.get("departmentId"), departmentId));
            }
            if (status != null) {
                predicates.add(cb.equal(root.get("status"), status));
            }
            if (hasText(q)) {
                predicates.add(cb.or(
                        containsIgnoreCase(cb, root.<String>get("employeeCode"), q),
                        containsIgnoreCase(cb, root.<String>get("fullName"), q),
                        containsIgnoreCase(cb, root.<String>get("email"), q),
                        containsIgnoreCase(cb, root.<String>get("designation"), q),
                        containsIgnoreCase(cb, department.<String>get("name"), q)));
            }
            return cb.and(predicates.toArray(new Predicate[0]));
        };
    }
}
