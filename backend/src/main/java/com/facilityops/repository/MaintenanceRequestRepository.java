package com.facilityops.repository;

import com.facilityops.entity.MaintenanceRequest;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.data.jpa.repository.Query;

public interface MaintenanceRequestRepository
        extends JpaRepository<MaintenanceRequest, Long>, JpaSpecificationExecutor<MaintenanceRequest> {

    /** Loads the related rows together with the requests, avoiding extra queries per row. */
    @Override
    @EntityGraph(attributePaths = {"building", "room", "room.floor", "asset", "requestedBy"})
    Page<MaintenanceRequest> findAll(Specification<MaintenanceRequest> spec, Pageable pageable);

    /** Next value of the SEQ_REQUEST_NO sequence created in 02_schema.sql. */
    @Query(value = "SELECT seq_request_no.NEXTVAL FROM dual", nativeQuery = true)
    long nextRequestSequence();
}
