package com.facilityops.repository;

import com.facilityops.entity.AssetAssignment;
import java.util.Optional;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface AssetAssignmentRepository
        extends JpaRepository<AssetAssignment, Long>, JpaSpecificationExecutor<AssetAssignment> {

    /** Loads asset and employee together with the assignments, avoiding extra queries per row. */
    @Override
    @EntityGraph(attributePaths = {"asset", "employee"})
    Page<AssetAssignment> findAll(Specification<AssetAssignment> spec, Pageable pageable);

    /**
     * Asset id of an assignment that is still active, selected as a plain value. No entity is loaded,
     * so nothing stale is left in the persistence context when the stored procedure then changes
     * the asset and assignment rows directly in the database.
     */
    @Query("select a.asset.assetId from AssetAssignment a where a.assignmentId = :id and a.returnDate is null")
    Optional<Long> findActiveAssetId(@Param("id") Long id);
}
