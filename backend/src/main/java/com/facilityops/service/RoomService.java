package com.facilityops.service;

import com.facilityops.common.DependencyCheck;
import com.facilityops.common.PageResponse;
import com.facilityops.common.PageableSupport;
import com.facilityops.dto.room.RoomRequest;
import com.facilityops.dto.room.RoomResponse;
import com.facilityops.entity.Floor;
import com.facilityops.entity.Room;
import com.facilityops.entity.RoomStatus;
import com.facilityops.entity.RoomType;
import com.facilityops.exception.BusinessRuleException;
import com.facilityops.exception.ResourceNotFoundException;
import com.facilityops.repository.FloorRepository;
import com.facilityops.repository.RoomRepository;
import com.facilityops.repository.RoomSpecifications;
import java.util.Locale;
import java.util.Set;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class RoomService {

    private static final Set<String> SORTABLE = Set.of(
            "roomId", "roomNumber", "roomType", "capacity", "status", "createdAt",
            "floor.floorNumber", "floor.building.buildingCode", "floor.building.name");

    private final RoomRepository repository;
    private final FloorRepository floorRepository;

    public PageResponse<RoomResponse> search(
            Long buildingId, Long floorId, RoomType roomType, RoomStatus status, String q, Pageable pageable) {
        Pageable safe = PageableSupport.restrictSort(pageable, SORTABLE);
        return PageResponse.from(
                repository.findAll(RoomSpecifications.filter(buildingId, floorId, roomType, status, q), safe)
                        .map(RoomResponse::from));
    }

    public RoomResponse get(Long id) {
        return RoomResponse.from(find(id));
    }

    @Transactional
    public RoomResponse create(RoomRequest request) {
        Floor floor = findFloor(request.floorId());
        String number = normalizeNumber(request.roomNumber());
        if (repository.existsByFloor_FloorIdAndRoomNumber(floor.getFloorId(), number)) {
            throw duplicate(floor, number);
        }
        Room room = new Room();
        apply(room, floor, number, request);
        return RoomResponse.from(repository.save(room));
    }

    @Transactional
    public RoomResponse update(Long id, RoomRequest request) {
        Room room = find(id);
        String number = normalizeNumber(request.roomNumber());
        boolean sameFloor = room.getFloor().getFloorId().equals(request.floorId());
        Floor floor = sameFloor ? room.getFloor() : findFloor(request.floorId());

        if (!sameFloor) {
            boolean otherBuilding = !room.getFloor().getBuilding().getBuildingId()
                    .equals(floor.getBuilding().getBuildingId());
            if (otherBuilding) {
                // Assets and requests store the building separately from the room, so a room
                // that is in use cannot change building without leaving them inconsistent.
                new DependencyCheck()
                        .add(repository.countAssets(id), "asset")
                        .add(repository.countMaintenanceRequests(id), "maintenance request")
                        .failIfAny("move room " + room.getRoomNumber() + " to another building");
            }
        }
        if (repository.existsByFloor_FloorIdAndRoomNumberAndRoomIdNot(floor.getFloorId(), number, id)) {
            throw duplicate(floor, number);
        }
        apply(room, floor, number, request);
        return RoomResponse.from(repository.saveAndFlush(room));
    }

    @Transactional
    public void delete(Long id) {
        Room room = find(id);
        new DependencyCheck()
                .add(repository.countAssets(id), "asset")
                .add(repository.countMaintenanceRequests(id), "maintenance request")
                .failIfAny("delete room " + room.getRoomNumber());
        repository.delete(room);
        repository.flush();
    }

    private Room find(Long id) {
        return repository.findById(id).orElseThrow(() -> new ResourceNotFoundException("Room", id));
    }

    private Floor findFloor(Long floorId) {
        return floorRepository.findById(floorId)
                .orElseThrow(() -> new ResourceNotFoundException("Floor", floorId));
    }

    private static BusinessRuleException duplicate(Floor floor, String roomNumber) {
        return BusinessRuleException.conflict("Room " + roomNumber + " already exists on floor "
                + floor.getFloorNumber() + " of building " + floor.getBuilding().getBuildingCode());
    }

    private static String normalizeNumber(String roomNumber) {
        return roomNumber.trim().toUpperCase(Locale.ROOT);
    }

    private static void apply(Room room, Floor floor, String number, RoomRequest request) {
        room.setFloor(floor);
        room.setRoomNumber(number);
        room.setRoomType(request.roomType());
        room.setCapacity(request.capacity());
        room.setStatus(request.status() == null ? RoomStatus.AVAILABLE : request.status());
    }
}
