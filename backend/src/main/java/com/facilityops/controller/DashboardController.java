package com.facilityops.controller;

import com.facilityops.dto.dashboard.DashboardResponse;
import com.facilityops.service.DashboardService;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

/** Read-only. Any signed-in user can see the dashboard. */
@RestController
@RequestMapping("/api/dashboard")
@RequiredArgsConstructor
public class DashboardController {

    private final DashboardService service;

    /** GET /api/dashboard?months=12. `months` (1 to 24) is the length of the monthly activity chart. */
    @GetMapping
    public DashboardResponse dashboard(@RequestParam(defaultValue = "12") int months) {
        return service.load(months);
    }
}
