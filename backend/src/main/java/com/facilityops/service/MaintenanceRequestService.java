package com.facilityops.service;

import static com.facilityops.common.SearchSupport.hasText;

import com.facilityops.common.PageResponse;
import com.facilityops.common.PageableSupport;
import com.facilityops.dto.maintenance.MaintenanceRequestRequest;
import com.facilityops.dto.maintenance.MaintenanceRequestResponse;
import com.facilityops.entity.Asset;
import com.facilityops.entity.AssetStatus;
import com.facilityops.entity.Building;
import com.facilityops.entity.Employee;
import com.facilityops.entity.EmployeeStatus;
import com.facilityops.entity.MaintenanceRequest;
import com.facilityops.entity.Priority;
import com.facilityops.entity.RequestStatus;
import com.facilityops.entity.Room;
import com.facilityops.exception.BusinessRuleException;
import com.facilityops.exception.OracleProcedureErrors;
import com.facilityops.exception.ResourceNotFoundException;
import com.facilityops.repository.AssetRepository;
import com.facilityops.repository.BuildingRepository;
import com.facilityops.repository.EmployeeRepository;
import com.facilityops.repository.MaintenanceProcedureRepository;
import com.facilityops.repository.MaintenanceRequestRepository;
import com.facilityops.repository.MaintenanceRequestSpecifications;
import com.facilityops.repository.RoomRepository;
import java.time.Year;
import java.util.Objects;
import java.util.Set;
import lombok.RequiredArgsConstructor;
import org.springframework.dao.DataAccessException;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * Maintenance requests. Their status moves OPEN -> IN_PROGRESS -> RESOLVED through the work order
 * procedures (CREATE_WORK_ORDER, COMPLETE_WORK_ORDER); this service only creates, edits and closes them.
 * Requests are never deleted, so the maintenance history is preserved.
 */
@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class MaintenanceRequestService {

    private static final Set<String> SORTABLE = Set.of(
            "requestId", "requestNo", "title", "priority", "status", "createdAt", "resolvedAt",
            "building.buildingCode", "building.name", "room.roomNumber", "asset.assetCode", "requestedBy.fullName");

    private final MaintenanceRequestRepository repository;
    private final BuildingRepository buildingRepository;
    private final RoomRepository roomRepository;
    private final AssetRepository assetRepository;
    private final EmployeeRepository employeeRepository;
    private final MaintenanceProcedureRepository procedures;

    private record Links(Building building, Room room, Asset asset, Employee requester) {
    }

    public PageResponse<MaintenanceRequestResponse> search(
            Long buildingId, Long roomId, Long assetId, Priority priority, RequestStatus status, String q,
            Pageable pageable) {
        Pageable safe = PageableSupport.restrictSort(pageable, SORTABLE);
        return PageResponse.from(
                repository.findAll(
                        MaintenanceRequestSpecifications.filter(buildingId, roomId, assetId, priority, status, q), safe)
                        .map(MaintenanceRequestResponse::from));
    }

    public MaintenanceRequestResponse get(Long id) {
        return MaintenanceRequestResponse.from(find(id));
    }

    @Transactional
    public MaintenanceRequestResponse create(MaintenanceRequestRequest request, String performedBy) {
        Links links = resolveLinks(request);
        requireActive(links.requester());

        MaintenanceRequest entity = new MaintenanceRequest();
        entity.setRequestNo(String.format("MR-%d-%04d", Year.now().getValue(), repository.nextRequestSequence()));
        entity.setStatus(RequestStatus.OPEN);
        entity.setPriority(request.priority() == null ? Priority.MEDIUM : request.priority());
        apply(entity, links, request);

        MaintenanceRequest saved = repository.save(entity);
        audit(saved.getRequestId(), "CREATED",
                "Request " + saved.getRequestNo() + " created: " + saved.getTitle(), performedBy);
        return MaintenanceRequestResponse.from(saved);
    }

    @Transactional
    public MaintenanceRequestResponse update(Long id, MaintenanceRequestRequest request) {
        MaintenanceRequest entity = find(id);

        switch (entity.getStatus()) {
            case RESOLVED, CLOSED -> throw BusinessRuleException.conflict(
                    "Request " + entity.getRequestNo() + " is " + entity.getStatus()
                            + " and can no longer be edited.");
            case IN_PROGRESS -> {
                // A work order exists and CREATE_WORK_ORDER already set the asset status from this request,
                // so the location, asset and requester are locked. Title, description and priority can change.
                boolean sameLinks = Objects.equals(entity.getBuilding().getBuildingId(), request.buildingId())
                        && Objects.equals(entity.getRoom() == null ? null : entity.getRoom().getRoomId(), request.roomId())
                        && Objects.equals(entity.getAsset() == null ? null : entity.getAsset().getAssetId(), request.assetId())
                        && Objects.equals(entity.getRequestedBy().getEmployeeId(), request.requestedById());
                if (!sameLinks) {
                    throw BusinessRuleException.conflict("Building, room, asset and requester cannot be changed "
                            + "after a work order was created. Only title, description and priority can be edited.");
                }
                entity.setTitle(request.title().trim());
                entity.setDescription(hasText(request.description()) ? request.description().trim() : null);
                if (request.priority() != null) {
                    entity.setPriority(request.priority());
                }
                return MaintenanceRequestResponse.from(repository.saveAndFlush(entity));
            }
            case OPEN -> {
                // fall through to the full update below
            }
        }

        Links links = resolveLinks(request);
        if (!Objects.equals(entity.getRequestedBy().getEmployeeId(), links.requester().getEmployeeId())) {
            requireActive(links.requester());
        }
        if (request.priority() != null) {
            entity.setPriority(request.priority());
        }
        apply(entity, links, request);
        return MaintenanceRequestResponse.from(repository.saveAndFlush(entity));
    }

    /** Closes a RESOLVED request, or an OPEN one that needs no work. IN_PROGRESS must be completed first. */
    @Transactional
    public MaintenanceRequestResponse close(Long id, String performedBy) {
        MaintenanceRequest entity = find(id);
        if (entity.getStatus() != RequestStatus.OPEN && entity.getStatus() != RequestStatus.RESOLVED) {
            throw BusinessRuleException.conflict("Request " + entity.getRequestNo() + " is " + entity.getStatus()
                    + ". Only OPEN or RESOLVED requests can be closed; complete the work order first.");
        }
        entity.setStatus(RequestStatus.CLOSED);
        MaintenanceRequest saved = repository.saveAndFlush(entity);
        audit(saved.getRequestId(), "CLOSED", "Request " + saved.getRequestNo() + " closed", performedBy);
        return MaintenanceRequestResponse.from(saved);
    }

    private MaintenanceRequest find(Long id) {
        return repository.findById(id).orElseThrow(() -> new ResourceNotFoundException("Maintenance request", id));
    }

    /**
     * Loads and cross-checks building, room, asset and requester:
     * the room and the asset must belong to the building; if both are given and the asset is kept in a
     * room, it must be that room. A request without a room takes the asset's room.
     */
    private Links resolveLinks(MaintenanceRequestRequest request) {
        Building building = buildingRepository.findById(request.buildingId())
                .orElseThrow(() -> new ResourceNotFoundException("Building", request.buildingId()));

        Room room = null;
        if (request.roomId() != null) {
            room = roomRepository.findById(request.roomId())
                    .orElseThrow(() -> new ResourceNotFoundException("Room", request.roomId()));
            if (!room.getFloor().getBuilding().getBuildingId().equals(building.getBuildingId())) {
                throw BusinessRuleException.badRequest("Room " + room.getRoomNumber()
                        + " does not belong to building " + building.getBuildingCode());
            }
        }

        Asset asset = null;
        if (request.assetId() != null) {
            asset = assetRepository.findById(request.assetId())
                    .orElseThrow(() -> new ResourceNotFoundException("Asset", request.assetId()));
            if (!asset.getBuilding().getBuildingId().equals(building.getBuildingId())) {
                throw BusinessRuleException.badRequest("Asset " + asset.getAssetCode()
                        + " does not belong to building " + building.getBuildingCode());
            }
            if (asset.getStatus() == AssetStatus.RETIRED) {
                throw BusinessRuleException.badRequest("Asset " + asset.getAssetCode() + " is retired");
            }
            if (asset.getRoom() != null) {
                if (room == null) {
                    room = asset.getRoom();
                } else if (!asset.getRoom().getRoomId().equals(room.getRoomId())) {
                    throw BusinessRuleException.badRequest("Asset " + asset.getAssetCode()
                            + " is in room " + asset.getRoom().getRoomNumber() + ", not in room " + room.getRoomNumber());
                }
            }
        }

        Employee requester = employeeRepository.findById(request.requestedById())
                .orElseThrow(() -> new ResourceNotFoundException("Employee", request.requestedById()));
        return new Links(building, room, asset, requester);
    }

    private static void requireActive(Employee employee) {
        if (employee.getStatus() != EmployeeStatus.ACTIVE) {
            throw BusinessRuleException.badRequest("Employee " + employee.getEmployeeCode() + " is not active");
        }
    }

    private static void apply(MaintenanceRequest entity, Links links, MaintenanceRequestRequest request) {
        entity.setTitle(request.title().trim());
        entity.setDescription(hasText(request.description()) ? request.description().trim() : null);
        entity.setBuilding(links.building());
        entity.setRoom(links.room());
        entity.setAsset(links.asset());
        entity.setRequestedBy(links.requester());
    }

    /** Writes the dashboard activity entry through the existing LOG_ACTIVITY procedure. */
    private void audit(Long requestId, String action, String description, String performedBy) {
        try {
            procedures.logActivity("MAINTENANCE_REQUEST", requestId, action, description, performedBy);
        } catch (DataAccessException ex) {
            throw OracleProcedureErrors.translate(ex);
        }
    }
}
