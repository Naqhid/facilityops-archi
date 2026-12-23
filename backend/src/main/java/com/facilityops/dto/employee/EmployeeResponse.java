package com.facilityops.dto.employee;

import com.facilityops.entity.Employee;
import com.facilityops.entity.EmployeeStatus;
import java.time.LocalDateTime;

public record EmployeeResponse(
        Long employeeId,
        String employeeCode,
        String fullName,
        String email,
        String phone,
        Long departmentId,
        String departmentCode,
        String departmentName,
        String designation,
        EmployeeStatus status,
        LocalDateTime createdAt,
        LocalDateTime updatedAt) {

    public static EmployeeResponse from(Employee e) {
        return new EmployeeResponse(
                e.getEmployeeId(),
                e.getEmployeeCode(),
                e.getFullName(),
                e.getEmail(),
                e.getPhone(),
                e.getDepartment().getDepartmentId(),
                e.getDepartment().getDeptCode(),
                e.getDepartment().getName(),
                e.getDesignation(),
                e.getStatus(),
                e.getCreatedAt(),
                e.getUpdatedAt());
    }
}
