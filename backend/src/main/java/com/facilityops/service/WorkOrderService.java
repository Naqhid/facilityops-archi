package com.facilityops.service;

import com.facilityops.common.PageResponse;
import com.facilityops.common.PageableSupport;
import com.facilityops.dto.workorder.WorkOrderCompleteRequest;
import com.facilityops.dto.workorder.WorkOrderCreateRequest;
import com.facilityops.dto.workorder.WorkOrderResponse;
import com.facilityops.dto.workorder.WorkOrderUpdateRequest;
import com.facilityops.entity.AppUser;
import com.facilityops.entity.Employee;
import com.facilityops.entity.EmployeeStatus;
import com.facilityops.entity.WorkOrder;
import com.facilityops.entity.WorkOrderStatus;
import com.facilityops.exception.BusinessRuleException;
import com.facilityops.exception.OracleProcedureErrors;
import com.facilityops.exception.ResourceNotFoundException;
import com.facilityops.repository.EmployeeRepository;
import com.facilityops.repository.MaintenanceProcedureRepository;
import com.facilityops.repository.MaintenanceProcedureRepository.CreatedWorkOrder;
import com.facilityops.repository.UserRepository;
import com.facilityops.repository.WorkOrderRepository;
import com.facilityops.repository.WorkOrderSpecifications;
import java.util.Set;
import lombok.RequiredArgsConstructor;
import org.springframework.dao.DataAccessException;
import org.springframework.data.domain.Pageable;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * Work orders. Creation and completion go through the CREATE_WORK_ORDER and COMPLETE_WORK_ORDER stored
 * procedures, which also move the request status and the asset status in the same database call.
 * Work orders are never deleted, so the history is preserved.
 */
@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class WorkOrderService {

    private static final Set<String> SORTABLE = Set.of(
            "workOrderId", "woNumber", "status", "scheduledDate", "completionDate", "cost", "createdAt",
            "request.requestNo", "assignedTo.fullName");

    private final WorkOrderRepository repository;
    private final EmployeeRepository employeeRepository;
    private final UserRepository userRepository;
    private final MaintenanceProcedureRepository procedures;

    public PageResponse<WorkOrderResponse> search(
            Long requestId, WorkOrderStatus status, Long technicianId, String q, Pageable pageable) {
        Pageable safe = PageableSupport.restrictSort(pageable, SORTABLE);
        return PageResponse.from(
                repository.findAll(WorkOrderSpecifications.filter(requestId, status, technicianId, q), safe)
                        .map(WorkOrderResponse::from));
    }

    public WorkOrderResponse get(Long id) {
        return WorkOrderResponse.from(find(id));
    }

    /** Converts an OPEN request into a PENDING work order (CREATE_WORK_ORDER). */
    @Transactional
    public WorkOrderResponse create(WorkOrderCreateRequest request, String performedBy) {
        CreatedWorkOrder created;
        try {
            created = procedures.createWorkOrder(request.requestId(), request.assignedToId(),
                    request.workDescription(), request.scheduledDate(), performedBy);
        } catch (DataAccessException ex) {
            throw OracleProcedureErrors.translate(ex);
        }
        // Read after the procedure, so the response shows the request already IN_PROGRESS.
        return WorkOrderResponse.from(find(created.workOrderId()));
    }

    /** Changes the technician, description or planned date of a work order that is not finished. */
    @Transactional
    public WorkOrderResponse update(Long id, WorkOrderUpdateRequest request) {
        WorkOrder workOrder = find(id);
        requireOpen(workOrder, "changed");

        if (!workOrder.getAssignedTo().getEmployeeId().equals(request.assignedToId())) {
            Employee technician = employeeRepository.findById(request.assignedToId())
                    .orElseThrow(() -> new ResourceNotFoundException("Employee", request.assignedToId()));
            if (technician.getStatus() != EmployeeStatus.ACTIVE) {
                throw BusinessRuleException.badRequest("Employee " + technician.getEmployeeCode() + " is not active");
            }
            workOrder.setAssignedTo(technician);
        }
        workOrder.setWorkDescription(request.workDescription().trim());
        workOrder.setScheduledDate(request.scheduledDate());
        return WorkOrderResponse.from(repository.saveAndFlush(workOrder));
    }

    /** PENDING -> IN_PROGRESS. A plain status change: the request is already IN_PROGRESS. */
    @Transactional
    public WorkOrderResponse start(Long id, String username, boolean manager) {
        requireOwnership(id, username, manager);
        WorkOrder workOrder = find(id);
        if (workOrder.getStatus() != WorkOrderStatus.PENDING) {
            throw BusinessRuleException.conflict("Work order " + workOrder.getWoNumber()
                    + " is " + workOrder.getStatus() + ". Only a PENDING work order can be started.");
        }
        workOrder.setStatus(WorkOrderStatus.IN_PROGRESS);
        WorkOrder saved = repository.saveAndFlush(workOrder);
        try {
            procedures.logActivity("WORK_ORDER", id, "STARTED", "Work order " + saved.getWoNumber() + " started", username);
        } catch (DataAccessException ex) {
            throw OracleProcedureErrors.translate(ex);
        }
        return WorkOrderResponse.from(saved);
    }

    /**
     * Completes the work order with its actual cost (COMPLETE_WORK_ORDER): status COMPLETED, completion date
     * today, request RESOLVED, and the asset back to AVAILABLE if it was UNDER_MAINTENANCE.
     */
    @Transactional
    public WorkOrderResponse complete(Long id, WorkOrderCompleteRequest request, String username, boolean manager) {
        requireOwnership(id, username, manager);   // reads an id only, so no stale entity is cached
        try {
            procedures.completeWorkOrder(id, request.cost(), username);
        } catch (DataAccessException ex) {
            throw OracleProcedureErrors.translate(ex);
        }
        return WorkOrderResponse.from(find(id));
    }

    private WorkOrder find(Long id) {
        return repository.findById(id).orElseThrow(() -> new ResourceNotFoundException("Work order", id));
    }

    private static void requireOpen(WorkOrder workOrder, String action) {
        if (workOrder.getStatus() != WorkOrderStatus.PENDING && workOrder.getStatus() != WorkOrderStatus.IN_PROGRESS) {
            throw BusinessRuleException.conflict("Work order " + workOrder.getWoNumber() + " is "
                    + workOrder.getStatus() + " and cannot be " + action + ".");
        }
    }

    /**
     * Admins and managers may act on any work order. A technician may start or complete only the work
     * orders assigned to the employee linked to their user account (USERS.EMPLOYEE_ID).
     */
    private void requireOwnership(Long workOrderId, String username, boolean manager) {
        if (manager) {
            return;
        }
        Long assignee = repository.findAssignedEmployeeId(workOrderId)
                .orElseThrow(() -> new ResourceNotFoundException("Work order", workOrderId));
        Long mine = userRepository.findByUsername(username).map(AppUser::getEmployeeId).orElse(null);
        if (mine == null || !mine.equals(assignee)) {
            throw new AccessDeniedException("This work order is assigned to another technician");
        }
    }
}
