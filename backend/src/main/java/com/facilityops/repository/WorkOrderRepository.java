package com.facilityops.repository;

import com.facilityops.entity.WorkOrder;
import java.util.Optional;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface WorkOrderRepository extends JpaRepository<WorkOrder, Long>, JpaSpecificationExecutor<WorkOrder> {

    /** Loads the request (with its location and asset) and the technician with the work orders. */
    @Override
    @EntityGraph(attributePaths = {"request", "request.building", "request.room", "request.asset", "assignedTo"})
    Page<WorkOrder> findAll(Specification<WorkOrder> spec, Pageable pageable);

    /**
     * The technician's employee id, selected as a plain value. No entity is loaded, so nothing stale is
     * left in the persistence context when COMPLETE_WORK_ORDER then changes rows directly in the database.
     */
    @Query("select w.assignedTo.employeeId from WorkOrder w where w.workOrderId = :id")
    Optional<Long> findAssignedEmployeeId(@Param("id") Long id);
}
