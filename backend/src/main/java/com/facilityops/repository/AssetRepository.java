package com.facilityops.repository;

import com.facilityops.entity.Asset;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface AssetRepository extends JpaRepository<Asset, Long>, JpaSpecificationExecutor<Asset> {

    /** Loads building, room and the room's floor with the assets, avoiding extra queries per row. */
    @Override
    @EntityGraph(attributePaths = {"building", "room", "room.floor"})
    Page<Asset> findAll(Specification<Asset> spec, Pageable pageable);

    boolean existsByAssetCodeIgnoreCaseAndAssetIdNot(String assetCode, Long assetId);

    // Native counts against tables whose entities arrive in later phases.
    @Query(value = "SELECT COUNT(*) FROM asset_assignments WHERE asset_id = :id", nativeQuery = true)
    long countAssignments(@Param("id") Long id);

    @Query(value = "SELECT COUNT(*) FROM maintenance_requests WHERE asset_id = :id", nativeQuery = true)
    long countMaintenanceRequests(@Param("id") Long id);
}
