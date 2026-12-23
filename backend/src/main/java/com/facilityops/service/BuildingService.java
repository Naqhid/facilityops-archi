package com.facilityops.service;

import com.facilityops.common.DependencyCheck;
import com.facilityops.common.PageResponse;
import com.facilityops.common.PageableSupport;
import com.facilityops.dto.building.BuildingRequest;
import com.facilityops.dto.building.BuildingResponse;
import com.facilityops.entity.Building;
import com.facilityops.exception.BusinessRuleException;
import com.facilityops.exception.ResourceNotFoundException;
import com.facilityops.repository.BuildingRepository;
import com.facilityops.repository.BuildingSpecifications;
import com.facilityops.repository.FloorRepository;
import java.util.Locale;
import java.util.Set;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class BuildingService {

    private static final Set<String> SORTABLE = Set.of("buildingId", "buildingCode", "name", "address", "createdAt");

    private final BuildingRepository repository;
    private final FloorRepository floorRepository;

    public PageResponse<BuildingResponse> search(String q, Pageable pageable) {
        Pageable safe = PageableSupport.restrictSort(pageable, SORTABLE);
        return PageResponse.from(repository.findAll(BuildingSpecifications.search(q), safe)
                .map(BuildingResponse::from));
    }

    public BuildingResponse get(Long id) {
        return BuildingResponse.from(find(id));
    }

    @Transactional
    public BuildingResponse create(BuildingRequest request) {
        String code = normalizeCode(request.buildingCode());
        if (repository.existsByBuildingCodeIgnoreCase(code)) {
            throw BusinessRuleException.conflict("Building code already exists: " + code);
        }
        Building building = new Building();
        apply(building, code, request);
        return BuildingResponse.from(repository.save(building));
    }

    @Transactional
    public BuildingResponse update(Long id, BuildingRequest request) {
        Building building = find(id);
        String code = normalizeCode(request.buildingCode());
        if (repository.existsByBuildingCodeIgnoreCaseAndBuildingIdNot(code, id)) {
            throw BusinessRuleException.conflict("Building code already exists: " + code);
        }
        apply(building, code, request);
        return BuildingResponse.from(repository.saveAndFlush(building));
    }

    @Transactional
    public void delete(Long id) {
        Building building = find(id);
        new DependencyCheck()
                .add(floorRepository.countByBuilding_BuildingId(id), "floor")
                .add(repository.countAssets(id), "asset")
                .add(repository.countMaintenanceRequests(id), "maintenance request")
                .failIfAny("delete building " + building.getBuildingCode());
        repository.delete(building);
        repository.flush();   // surfaces any remaining FK violation as HTTP 409 right here
    }

    private Building find(Long id) {
        return repository.findById(id).orElseThrow(() -> new ResourceNotFoundException("Building", id));
    }

    private static String normalizeCode(String code) {
        return code.trim().toUpperCase(Locale.ROOT);
    }

    private static void apply(Building building, String code, BuildingRequest request) {
        building.setBuildingCode(code);
        building.setName(request.name().trim());
        building.setAddress(request.address().trim());
        building.setDescription(request.description() == null || request.description().isBlank()
                ? null : request.description().trim());
    }
}
