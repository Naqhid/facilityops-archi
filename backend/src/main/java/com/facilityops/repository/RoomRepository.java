package com.facilityops.repository;

import com.facilityops.entity.Room;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface RoomRepository extends JpaRepository<Room, Long>, JpaSpecificationExecutor<Room> {

    /** Loads floor and building together with the rooms, avoiding extra queries per row. */
    @Override
    @EntityGraph(attributePaths = {"floor", "floor.building"})
    Page<Room> findAll(Specification<Room> spec, Pageable pageable);

    boolean existsByFloor_FloorId(Long floorId);

    long countByFloor_FloorId(Long floorId);

    boolean existsByFloor_FloorIdAndRoomNumber(Long floorId, String roomNumber);

    boolean existsByFloor_FloorIdAndRoomNumberAndRoomIdNot(Long floorId, String roomNumber, Long roomId);

    // Native counts against tables whose entities arrive in later phases.
    @Query(value = "SELECT COUNT(*) FROM assets WHERE room_id = :id", nativeQuery = true)
    long countAssets(@Param("id") Long id);

    @Query(value = "SELECT COUNT(*) FROM maintenance_requests WHERE room_id = :id", nativeQuery = true)
    long countMaintenanceRequests(@Param("id") Long id);
}
