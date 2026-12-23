package com.facilityops.controller;

import com.facilityops.common.PageResponse;
import com.facilityops.dto.workorder.WorkOrderCompleteRequest;
import com.facilityops.dto.workorder.WorkOrderCreateRequest;
import com.facilityops.dto.workorder.WorkOrderResponse;
import com.facilityops.dto.workorder.WorkOrderUpdateRequest;
import com.facilityops.entity.WorkOrderStatus;
import com.facilityops.service.WorkOrderService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.data.web.PageableDefault;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.GrantedAuthority;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

/** There is no DELETE: work order history is preserved. */
@RestController
@RequestMapping("/api/work-orders")
@RequiredArgsConstructor
public class WorkOrderController {

    private static final String CAN_WRITE = "hasAnyRole('ADMIN','MANAGER')";
    private static final String CAN_WORK = "hasAnyRole('ADMIN','MANAGER','TECHNICIAN')";

    private final WorkOrderService service;

    /** All filters optional: GET /api/work-orders?requestId=1&status=PENDING&technicianId=2&q=forklift */
    @GetMapping
    public PageResponse<WorkOrderResponse> list(
            @RequestParam(required = false) Long requestId,
            @RequestParam(required = false) WorkOrderStatus status,
            @RequestParam(required = false) Long technicianId,
            @RequestParam(required = false) String q,
            @PageableDefault(size = 10, sort = {"createdAt", "workOrderId"}, direction = Sort.Direction.DESC)
            Pageable pageable) {
        return service.search(requestId, status, technicianId, q, pageable);
    }

    @GetMapping("/{id}")
    public WorkOrderResponse get(@PathVariable Long id) {
        return service.get(id);
    }

    /** Converts an OPEN maintenance request into a work order (calls CREATE_WORK_ORDER). */
    @PostMapping
    @PreAuthorize(CAN_WRITE)
    @ResponseStatus(HttpStatus.CREATED)
    public WorkOrderResponse create(@Valid @RequestBody WorkOrderCreateRequest request, Authentication authentication) {
        return service.create(request, authentication.getName());
    }

    @PutMapping("/{id}")
    @PreAuthorize(CAN_WRITE)
    public WorkOrderResponse update(@PathVariable Long id, @Valid @RequestBody WorkOrderUpdateRequest request) {
        return service.update(id, request);
    }

    /** PENDING -> IN_PROGRESS. Technicians can start only their own work orders. */
    @PostMapping("/{id}/start")
    @PreAuthorize(CAN_WORK)
    public WorkOrderResponse start(@PathVariable Long id, Authentication authentication) {
        return service.start(id, authentication.getName(), isManager(authentication));
    }

    /** Completes the work order with its actual cost (calls COMPLETE_WORK_ORDER). Technicians: own work orders only. */
    @PostMapping("/{id}/complete")
    @PreAuthorize(CAN_WORK)
    public WorkOrderResponse complete(
            @PathVariable Long id, @Valid @RequestBody WorkOrderCompleteRequest request, Authentication authentication) {
        return service.complete(id, request, authentication.getName(), isManager(authentication));
    }

    private static boolean isManager(Authentication authentication) {
        return authentication.getAuthorities().stream()
                .map(GrantedAuthority::getAuthority)
                .anyMatch(role -> role.equals("ROLE_ADMIN") || role.equals("ROLE_MANAGER"));
    }
}
