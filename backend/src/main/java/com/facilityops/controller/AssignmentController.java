package com.facilityops.controller;

import com.facilityops.common.PageResponse;
import com.facilityops.dto.assignment.AssignAssetRequest;
import com.facilityops.dto.assignment.AssignmentResponse;
import com.facilityops.dto.assignment.ReturnAssetRequest;
import com.facilityops.entity.AssignmentStatus;
import com.facilityops.service.AssignmentService;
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
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

/** There is no PUT or DELETE: assignment history is preserved. */
@RestController
@RequestMapping("/api/assignments")
@RequiredArgsConstructor
public class AssignmentController {

    private static final String CAN_WRITE = "hasAnyRole('ADMIN','MANAGER')";

    private final AssignmentService service;

    /** All filters optional: GET /api/assignments?employeeId=1&assetId=2&status=ACTIVE&q=dell */
    @GetMapping
    public PageResponse<AssignmentResponse> list(
            @RequestParam(required = false) Long employeeId,
            @RequestParam(required = false) Long assetId,
            @RequestParam(required = false) AssignmentStatus status,
            @RequestParam(required = false) String q,
            @PageableDefault(size = 10, sort = {"assignedDate", "assignmentId"}, direction = Sort.Direction.DESC)
            Pageable pageable) {
        return service.search(employeeId, assetId, status, q, pageable);
    }

    @GetMapping("/{id}")
    public AssignmentResponse get(@PathVariable Long id) {
        return service.get(id);
    }

    /** Assigns an available asset to an active employee (calls ASSIGN_ASSET). */
    @PostMapping
    @PreAuthorize(CAN_WRITE)
    @ResponseStatus(HttpStatus.CREATED)
    public AssignmentResponse assign(@Valid @RequestBody AssignAssetRequest request, Authentication authentication) {
        return service.assign(request, authentication.getName());
    }

    /** Returns the asset of an active assignment (calls RETURN_ASSET). The body is optional. */
    @PostMapping("/{id}/return")
    @PreAuthorize(CAN_WRITE)
    public AssignmentResponse returnAsset(
            @PathVariable Long id,
            @Valid @RequestBody(required = false) ReturnAssetRequest request,
            Authentication authentication) {
        return service.returnAsset(id, request, authentication.getName());
    }
}
