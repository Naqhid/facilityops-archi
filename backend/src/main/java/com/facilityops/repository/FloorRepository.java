package com.facilityops.repository;

import com.facilityops.entity.Floor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;

public interface FloorRepository extends JpaRepository<Floor, Long>, JpaSpecificationExecutor<Floor> {

    /** Loads the building together with the floors, avoiding one extra query per row. */
    @Override
    @EntityGraph(attributePaths = "building")
    Page<Floor> findAll(Specification<Floor> spec, Pageable pageable);

    boolean existsByBuilding_BuildingIdAndFloorNumber(Long buildingId, Integer floorNumber);

    boolean existsByBuilding_BuildingIdAndFloorNumberAndFloorIdNot(Long buildingId, Integer floorNumber, Long floorId);

    long countByBuilding_BuildingId(Long buildingId);
}
