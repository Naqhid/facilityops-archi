package com.facilityops.service;

import static com.facilityops.common.SearchSupport.hasText;

import com.facilityops.common.DependencyCheck;
import com.facilityops.common.PageResponse;
import com.facilityops.common.PageableSupport;
import com.facilityops.dto.asset.AssetCreateRequest;
import com.facilityops.dto.asset.AssetResponse;
import com.facilityops.dto.asset.AssetUpdateRequest;
import com.facilityops.entity.Asset;
import com.facilityops.entity.AssetCategory;
import com.facilityops.entity.AssetStatus;
import com.facilityops.entity.Building;
import com.facilityops.entity.Room;
import com.facilityops.exception.BusinessRuleException;
import com.facilityops.exception.OracleProcedureErrors;
import com.facilityops.exception.ResourceNotFoundException;
import com.facilityops.repository.AssetProcedureRepository;
import com.facilityops.repository.AssetRepository;
import com.facilityops.repository.AssetSpecifications;
import com.facilityops.repository.BuildingRepository;
import com.facilityops.repository.RoomRepository;
import java.util.Locale;
import java.util.Set;
import lombok.RequiredArgsConstructor;
import org.springframework.dao.DataAccessException;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class AssetService {

    private static final Set<String> SORTABLE = Set.of(
            "assetId", "assetCode", "name", "category", "status", "purchaseDate", "cost", "createdAt",
            "building.buildingCode", "building.name", "room.roomNumber");

    private final AssetRepository repository;
    private final AssetProcedureRepository procedures;
    private final BuildingRepository buildingRepository;
    private final RoomRepository roomRepository;

    public PageResponse<AssetResponse> search(
            Long buildingId, Long roomId, AssetCategory category, AssetStatus status, String q, Pageable pageable) {
        Pageable safe = PageableSupport.restrictSort(pageable, SORTABLE);
        return PageResponse.from(
                repository.findAll(AssetSpecifications.filter(buildingId, roomId, category, status, q), safe)
                        .map(AssetResponse::from));
    }

    public AssetResponse get(Long id) {
        return AssetResponse.from(find(id));
    }

    /**
     * Creation goes through the ADD_ASSET stored procedure, which validates the building and the
     * room-in-building rule, rejects duplicate codes, inserts the asset as AVAILABLE and writes the
     * activity log in one database call. The procedure has no description parameter, so the
     * description is saved afterwards in the same transaction.
     */
    @Transactional
    public AssetResponse create(AssetCreateRequest request, String performedBy) {
        long assetId;
        try {
            assetId = procedures.addAsset(request.assetCode(), request.name(), request.category(),
                    request.purchaseDate(), request.cost(), request.buildingId(), request.roomId(), performedBy);
        } catch (DataAccessException ex) {
            throw OracleProcedureErrors.translate(ex);
        }

        Asset asset = find(assetId);
        if (hasText(request.description())) {
            asset.setDescription(request.description().trim());
            asset = repository.saveAndFlush(asset);
        }
        return AssetResponse.from(asset);
    }

    @Transactional
    public AssetResponse update(Long id, AssetUpdateRequest request) {
        Asset asset = find(id);
        String code = request.assetCode().trim().toUpperCase(Locale.ROOT);
        if (repository.existsByAssetCodeIgnoreCaseAndAssetIdNot(code, id)) {
            throw BusinessRuleException.conflict("Asset code already exists: " + code);
        }

        Building building = findBuilding(request.buildingId());
        Room room = resolveRoom(request.roomId(), building);
        changeStatus(asset, request.status());

        asset.setAssetCode(code);
        asset.setName(request.name().trim());
        asset.setCategory(request.category());
        asset.setDescription(hasText(request.description()) ? request.description().trim() : null);
        asset.setPurchaseDate(request.purchaseDate());
        asset.setCost(request.cost());
        asset.setBuilding(building);
        asset.setRoom(room);
        return AssetResponse.from(repository.saveAndFlush(asset));
    }

    @Transactional
    public void delete(Long id) {
        Asset asset = find(id);
        new DependencyCheck()
                .add(repository.countAssignments(id), "assignment record")
                .add(repository.countMaintenanceRequests(id), "maintenance request")
                .failIfAny("delete asset " + asset.getAssetCode());
        repository.delete(asset);
        repository.flush();   // surfaces any remaining FK violation as HTTP 409 right here
    }

    private Asset find(Long id) {
        return repository.findById(id).orElseThrow(() -> new ResourceNotFoundException("Asset", id));
    }

    private Building findBuilding(Long buildingId) {
        return buildingRepository.findById(buildingId)
                .orElseThrow(() -> new ResourceNotFoundException("Building", buildingId));
    }

    /** Returns the room (or null) after checking that it exists and belongs to the given building. */
    private Room resolveRoom(Long roomId, Building building) {
        if (roomId == null) {
            return null;
        }
        Room room = roomRepository.findById(roomId)
                .orElseThrow(() -> new ResourceNotFoundException("Room", roomId));
        if (!room.getFloor().getBuilding().getBuildingId().equals(building.getBuildingId())) {
            throw BusinessRuleException.badRequest("Room " + room.getRoomNumber()
                    + " does not belong to building " + building.getBuildingCode());
        }
        return room;
    }

    /** Only AVAILABLE and RETIRED can be switched by hand. Null or unchanged keeps the status. */
    private static void changeStatus(Asset asset, AssetStatus target) {
        AssetStatus current = asset.getStatus();
        if (target == null || target == current) {
            return;
        }
        boolean allowed = (current == AssetStatus.AVAILABLE && target == AssetStatus.RETIRED)
                || (current == AssetStatus.RETIRED && target == AssetStatus.AVAILABLE);
        if (!allowed) {
            throw BusinessRuleException.conflict("Status cannot be changed from " + current + " to " + target
                    + " here. ASSIGNED is set by assigning the asset and UNDER_MAINTENANCE by work orders;"
                    + " only AVAILABLE and RETIRED can be switched manually.");
        }
        asset.setStatus(target);
    }
}
