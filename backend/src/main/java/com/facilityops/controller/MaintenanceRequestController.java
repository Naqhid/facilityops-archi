package com.facilityops.controller;

import com.facilityops.common.PageResponse;
import com.facilityops.dto.maintenance.MaintenanceRequestRequest;
import com.facilityops.dto.maintenance.MaintenanceRequestResponse;
import com.facilityops.entity.Priority;
import com.facilityops.entity.RequestStatus;
import com.facilityops.service.MaintenanceRequestService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.data.web.PageableDefault;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

/** There is no DELETE: maintenance history is preserved. */
@RestController
@RequestMapping("/api/maintenance-requests")
@RequiredArgsConstructor
public class MaintenanceRequestController {

    private static final String CAN_WRITE = "hasAnyRole('ADMIN','MANAGER')";

    private final MaintenanceRequestService service;

    /** All filters optional: GET /api/maintenance-requests?buildingId=1&roomId=2&assetId=3&priority=HIGH&status=OPEN&q=leak */
    @GetMapping
    public PageResponse<MaintenanceRequestResponse> list(
            @RequestParam(required = false) Long buildingId,
            @RequestParam(required = false) Long roomId,
            @RequestParam(required = false) Long assetId,
            @RequestParam(required = false) Priority priority,
            @RequestParam(required = false) RequestStatus status,
            @RequestParam(required = false) String q,
            @PageableDefault(size = 10, sort = {"createdAt", "requestId"}, direction = Sort.Direction.DESC)
            Pageable pageable) {
        return service.search(buildingId, roomId, assetId, priority, status, q, pageable);
    }

    @GetMapping("/{id}")
    public MaintenanceRequestResponse get(@PathVariable Long id) {
        return service.get(id);
    }

    @PostMapping
    @PreAuthorize(CAN_WRITE)
    @ResponseStatus(HttpStatus.CREATED)
    public MaintenanceRequestResponse create(
            @Valid @RequestBody MaintenanceRequestRequest request, Authentication authentication) {
        return service.create(request, authentication.getName());
    }

    @PutMapping("/{id}")
    @PreAuthorize(CAN_WRITE)
    public MaintenanceRequestResponse update(@PathVariable Long id, @Valid @RequestBody MaintenanceRequestRequest request) {
        return service.update(id, request);
    }

    /** Closes an OPEN or RESOLVED request. */
    @PostMapping("/{id}/close")
    @PreAuthorize(CAN_WRITE)
    public MaintenanceRequestResponse close(@PathVariable Long id, Authentication authentication) {
        return service.close(id, authentication.getName());
    }
}
