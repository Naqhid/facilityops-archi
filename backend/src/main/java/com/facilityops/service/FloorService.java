package com.facilityops.service;

import com.facilityops.common.DependencyCheck;
import com.facilityops.common.PageResponse;
import com.facilityops.common.PageableSupport;
import com.facilityops.dto.floor.FloorRequest;
import com.facilityops.dto.floor.FloorResponse;
import com.facilityops.entity.Building;
import com.facilityops.entity.Floor;
import com.facilityops.exception.BusinessRuleException;
import com.facilityops.exception.ResourceNotFoundException;
import com.facilityops.repository.BuildingRepository;
import com.facilityops.repository.FloorRepository;
import com.facilityops.repository.FloorSpecifications;
import com.facilityops.repository.RoomRepository;
import java.util.Set;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class FloorService {

    private static final Set<String> SORTABLE = Set.of(
            "floorId", "floorNumber", "description", "createdAt", "building.buildingCode", "building.name");

    private final FloorRepository repository;
    private final BuildingRepository buildingRepository;
    private final RoomRepository roomRepository;

    public PageResponse<FloorResponse> search(Long buildingId, String q, Pageable pageable) {
        Pageable safe = PageableSupport.restrictSort(pageable, SORTABLE);
        return PageResponse.from(repository.findAll(FloorSpecifications.filter(buildingId, q), safe)
                .map(FloorResponse::from));
    }

    public FloorResponse get(Long id) {
        return FloorResponse.from(find(id));
    }

    @Transactional
    public FloorResponse create(FloorRequest request) {
        Building building = findBuilding(request.buildingId());
        if (repository.existsByBuilding_BuildingIdAndFloorNumber(building.getBuildingId(), request.floorNumber())) {
            throw duplicate(building, request.floorNumber());
        }
        Floor floor = new Floor();
        apply(floor, building, request);
        return FloorResponse.from(repository.save(floor));
    }

    @Transactional
    public FloorResponse update(Long id, FloorRequest request) {
        Floor floor = find(id);
        boolean sameBuilding = floor.getBuilding().getBuildingId().equals(request.buildingId());
        Building building = sameBuilding ? floor.getBuilding() : findBuilding(request.buildingId());

        if (!sameBuilding && roomRepository.existsByFloor_FloorId(id)) {
            // Rooms (and the assets in them) belong to a building through their floor.
            throw BusinessRuleException.conflict(
                    "Cannot move this floor to another building because it still has rooms.");
        }
        if (repository.existsByBuilding_BuildingIdAndFloorNumberAndFloorIdNot(
                building.getBuildingId(), request.floorNumber(), id)) {
            throw duplicate(building, request.floorNumber());
        }
        apply(floor, building, request);
        return FloorResponse.from(repository.saveAndFlush(floor));
    }

    @Transactional
    public void delete(Long id) {
        Floor floor = find(id);
        new DependencyCheck()
                .add(roomRepository.countByFloor_FloorId(id), "room")
                .failIfAny("delete floor " + floor.getFloorNumber() + " of building "
                        + floor.getBuilding().getBuildingCode());
        repository.delete(floor);
        repository.flush();
    }

    private Floor find(Long id) {
        return repository.findById(id).orElseThrow(() -> new ResourceNotFoundException("Floor", id));
    }

    private Building findBuilding(Long buildingId) {
        return buildingRepository.findById(buildingId)
                .orElseThrow(() -> new ResourceNotFoundException("Building", buildingId));
    }

    private static BusinessRuleException duplicate(Building building, Integer floorNumber) {
        return BusinessRuleException.conflict(
                "Floor " + floorNumber + " already exists in building " + building.getBuildingCode());
    }

    private static void apply(Floor floor, Building building, FloorRequest request) {
        floor.setBuilding(building);
        floor.setFloorNumber(request.floorNumber());
        floor.setDescription(request.description() == null || request.description().isBlank()
                ? null : request.description().trim());
    }
}
