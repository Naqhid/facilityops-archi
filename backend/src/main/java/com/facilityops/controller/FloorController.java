package com.facilityops.controller;

import com.facilityops.common.PageResponse;
import com.facilityops.dto.floor.FloorRequest;
import com.facilityops.dto.floor.FloorResponse;
import com.facilityops.service.FloorService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Pageable;
import org.springframework.data.web.PageableDefault;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/floors")
@RequiredArgsConstructor
public class FloorController {

    private static final String CAN_WRITE = "hasAnyRole('ADMIN','MANAGER')";

    private final FloorService service;

    /** List floors, optionally for one building: GET /api/floors?buildingId=1 */
    @GetMapping
    public PageResponse<FloorResponse> list(
            @RequestParam(required = false) Long buildingId,
            @RequestParam(required = false) String q,
            @PageableDefault(size = 10, sort = {"building.buildingCode", "floorNumber"}) Pageable pageable) {
        return service.search(buildingId, q, pageable);
    }

    @GetMapping("/{id}")
    public FloorResponse get(@PathVariable Long id) {
        return service.get(id);
    }

    @PostMapping
    @PreAuthorize(CAN_WRITE)
    @ResponseStatus(HttpStatus.CREATED)
    public FloorResponse create(@Valid @RequestBody FloorRequest request) {
        return service.create(request);
    }

    @PutMapping("/{id}")
    @PreAuthorize(CAN_WRITE)
    public FloorResponse update(@PathVariable Long id, @Valid @RequestBody FloorRequest request) {
        return service.update(id, request);
    }

    @DeleteMapping("/{id}")
    @PreAuthorize(CAN_WRITE)
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void delete(@PathVariable Long id) {
        service.delete(id);
    }
}
