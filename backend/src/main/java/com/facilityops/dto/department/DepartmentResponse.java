package com.facilityops.dto.department;

import com.facilityops.entity.Department;
import java.time.LocalDateTime;

public record DepartmentResponse(
        Long departmentId,
        String deptCode,
        String name,
        String description,
        LocalDateTime createdAt,
        LocalDateTime updatedAt) {

    public static DepartmentResponse from(Department d) {
        return new DepartmentResponse(d.getDepartmentId(), d.getDeptCode(), d.getName(),
                d.getDescription(), d.getCreatedAt(), d.getUpdatedAt());
    }
}
