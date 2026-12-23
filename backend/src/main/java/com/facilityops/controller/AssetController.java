package com.facilityops.controller;

import com.facilityops.common.PageResponse;
import com.facilityops.dto.asset.AssetCreateRequest;
import com.facilityops.dto.asset.AssetResponse;
import com.facilityops.dto.asset.AssetUpdateRequest;
import com.facilityops.entity.AssetCategory;
import com.facilityops.entity.AssetStatus;
import com.facilityops.service.AssetService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Pageable;
import org.springframework.data.web.PageableDefault;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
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
@RequestMapping("/api/assets")
@RequiredArgsConstructor
public class AssetController {

    private static final String CAN_WRITE = "hasAnyRole('ADMIN','MANAGER')";

    private final AssetService service;

    /** All filters optional: GET /api/assets?buildingId=1&roomId=2&category=HVAC&status=AVAILABLE&q=dell */
    @GetMapping
    public PageResponse<AssetResponse> list(
            @RequestParam(required = false) Long buildingId,
            @RequestParam(required = false) Long roomId,
            @RequestParam(required = false) AssetCategory category,
            @RequestParam(required = false) AssetStatus status,
            @RequestParam(required = false) String q,
            @PageableDefault(size = 10, sort = "assetCode") Pageable pageable) {
        return service.search(buildingId, roomId, category, status, q, pageable);
    }

    @GetMapping("/{id}")
    public AssetResponse get(@PathVariable Long id) {
        return service.get(id);
    }

    @PostMapping
    @PreAuthorize(CAN_WRITE)
    @ResponseStatus(HttpStatus.CREATED)
    public AssetResponse create(@Valid @RequestBody AssetCreateRequest request, Authentication authentication) {
        return service.create(request, authentication.getName());
    }

    @PutMapping("/{id}")
    @PreAuthorize(CAN_WRITE)
    public AssetResponse update(@PathVariable Long id, @Valid @RequestBody AssetUpdateRequest request) {
        return service.update(id, request);
    }

    @DeleteMapping("/{id}")
    @PreAuthorize(CAN_WRITE)
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void delete(@PathVariable Long id) {
        service.delete(id);
    }
}
