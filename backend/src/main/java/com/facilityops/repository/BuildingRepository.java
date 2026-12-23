package com.facilityops.repository;

import com.facilityops.entity.Building;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface BuildingRepository extends JpaRepository<Building, Long>, JpaSpecificationExecutor<Building> {

    boolean existsByBuildingCodeIgnoreCase(String buildingCode);

    boolean existsByBuildingCodeIgnoreCaseAndBuildingIdNot(String buildingCode, Long buildingId);

    // Counts against tables whose entities arrive in later phases (ASSETS, MAINTENANCE_REQUESTS).
    // Native SQL keeps the delete check accurate today and needs no change later.
    @Query(value = "SELECT COUNT(*) FROM assets WHERE building_id = :id", nativeQuery = true)
    long countAssets(@Param("id") Long id);

    @Query(value = "SELECT COUNT(*) FROM maintenance_requests WHERE building_id = :id", nativeQuery = true)
    long countMaintenanceRequests(@Param("id") Long id);
}
