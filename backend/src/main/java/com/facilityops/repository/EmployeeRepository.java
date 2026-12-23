package com.facilityops.repository;

import com.facilityops.entity.Employee;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface EmployeeRepository extends JpaRepository<Employee, Long>, JpaSpecificationExecutor<Employee> {

    /** Loads the department with the employees, avoiding one extra query per row. */
    @Override
    @EntityGraph(attributePaths = "department")
    Page<Employee> findAll(Specification<Employee> spec, Pageable pageable);

    boolean existsByEmployeeCodeIgnoreCase(String employeeCode);

    boolean existsByEmployeeCodeIgnoreCaseAndEmployeeIdNot(String employeeCode, Long employeeId);

    boolean existsByEmailIgnoreCase(String email);

    boolean existsByEmailIgnoreCaseAndEmployeeIdNot(String email, Long employeeId);

    // Native counts for the delete / deactivate rules. They read tables whose entities arrive in
    // later phases (maintenance requests, work orders) or are not needed as entities here (users).
    @Query(value = "SELECT COUNT(*) FROM asset_assignments WHERE employee_id = :id", nativeQuery = true)
    long countAssignments(@Param("id") Long id);

    @Query(value = "SELECT COUNT(*) FROM asset_assignments WHERE employee_id = :id AND return_date IS NULL",
            nativeQuery = true)
    long countActiveAssignments(@Param("id") Long id);

    @Query(value = "SELECT COUNT(*) FROM maintenance_requests WHERE requested_by = :id", nativeQuery = true)
    long countMaintenanceRequests(@Param("id") Long id);

    @Query(value = "SELECT COUNT(*) FROM work_orders WHERE assigned_to = :id", nativeQuery = true)
    long countWorkOrders(@Param("id") Long id);

    @Query(value = "SELECT COUNT(*) FROM users WHERE employee_id = :id", nativeQuery = true)
    long countUserAccounts(@Param("id") Long id);
}
