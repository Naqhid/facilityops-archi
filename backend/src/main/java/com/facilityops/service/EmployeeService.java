package com.facilityops.service;

import static com.facilityops.common.SearchSupport.hasText;

import com.facilityops.common.DependencyCheck;
import com.facilityops.common.PageResponse;
import com.facilityops.common.PageableSupport;
import com.facilityops.dto.employee.EmployeeRequest;
import com.facilityops.dto.employee.EmployeeResponse;
import com.facilityops.entity.Department;
import com.facilityops.entity.Employee;
import com.facilityops.entity.EmployeeStatus;
import com.facilityops.exception.BusinessRuleException;
import com.facilityops.exception.ResourceNotFoundException;
import com.facilityops.repository.DepartmentRepository;
import com.facilityops.repository.EmployeeRepository;
import com.facilityops.repository.EmployeeSpecifications;
import java.util.Locale;
import java.util.Set;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class EmployeeService {

    private static final Set<String> SORTABLE = Set.of(
            "employeeId", "employeeCode", "fullName", "email", "designation", "status", "createdAt",
            "department.deptCode", "department.name");

    private final EmployeeRepository repository;
    private final DepartmentRepository departmentRepository;

    public PageResponse<EmployeeResponse> search(Long departmentId, EmployeeStatus status, String q, Pageable pageable) {
        Pageable safe = PageableSupport.restrictSort(pageable, SORTABLE);
        return PageResponse.from(repository.findAll(EmployeeSpecifications.filter(departmentId, status, q), safe)
                .map(EmployeeResponse::from));
    }

    public EmployeeResponse get(Long id) {
        return EmployeeResponse.from(find(id));
    }

    @Transactional
    public EmployeeResponse create(EmployeeRequest request) {
        String code = normalizeCode(request.employeeCode());
        String email = normalizeEmail(request.email());
        if (repository.existsByEmployeeCodeIgnoreCase(code)) {
            throw BusinessRuleException.conflict("Employee code already exists: " + code);
        }
        if (repository.existsByEmailIgnoreCase(email)) {
            throw BusinessRuleException.conflict("Email already exists: " + email);
        }
        Employee employee = new Employee();
        apply(employee, code, email, findDepartment(request.departmentId()), request);
        employee.setStatus(request.status() == null ? EmployeeStatus.ACTIVE : request.status());
        return EmployeeResponse.from(repository.save(employee));
    }

    @Transactional
    public EmployeeResponse update(Long id, EmployeeRequest request) {
        Employee employee = find(id);
        String code = normalizeCode(request.employeeCode());
        String email = normalizeEmail(request.email());
        if (repository.existsByEmployeeCodeIgnoreCaseAndEmployeeIdNot(code, id)) {
            throw BusinessRuleException.conflict("Employee code already exists: " + code);
        }
        if (repository.existsByEmailIgnoreCaseAndEmployeeIdNot(email, id)) {
            throw BusinessRuleException.conflict("Email already exists: " + email);
        }

        EmployeeStatus newStatus = request.status() == null ? employee.getStatus() : request.status();
        if (newStatus == EmployeeStatus.INACTIVE && employee.getStatus() == EmployeeStatus.ACTIVE) {
            // An inactive employee cannot be assigned assets, so assets still held must be returned first.
            new DependencyCheck()
                    .add(repository.countActiveAssignments(id), "active asset assignment")
                    .failIfAny("deactivate employee " + employee.getEmployeeCode());
        }

        apply(employee, code, email, findDepartment(request.departmentId()), request);
        employee.setStatus(newStatus);
        return EmployeeResponse.from(repository.saveAndFlush(employee));
    }

    @Transactional
    public void delete(Long id) {
        Employee employee = find(id);
        // Assignment history must be preserved, so any history blocks the delete.
        new DependencyCheck()
                .add(repository.countAssignments(id), "asset assignment record")
                .add(repository.countMaintenanceRequests(id), "maintenance request")
                .add(repository.countWorkOrders(id), "work order")
                .add(repository.countUserAccounts(id), "user account")
                .failIfAny("delete employee " + employee.getEmployeeCode());
        repository.delete(employee);
        repository.flush();   // surfaces any remaining FK violation as HTTP 409 right here
    }

    private Employee find(Long id) {
        return repository.findById(id).orElseThrow(() -> new ResourceNotFoundException("Employee", id));
    }

    private Department findDepartment(Long departmentId) {
        return departmentRepository.findById(departmentId)
                .orElseThrow(() -> new ResourceNotFoundException("Department", departmentId));
    }

    private static String normalizeCode(String code) {
        return code.trim().toUpperCase(Locale.ROOT);
    }

    /** Stored in lower case so the unique constraint on EMAIL behaves case-insensitively. */
    private static String normalizeEmail(String email) {
        return email.trim().toLowerCase(Locale.ROOT);
    }

    private static void apply(Employee employee, String code, String email, Department department,
                              EmployeeRequest request) {
        employee.setEmployeeCode(code);
        employee.setFullName(request.fullName().trim());
        employee.setEmail(email);
        employee.setPhone(hasText(request.phone()) ? request.phone().trim() : null);
        employee.setDepartment(department);
        employee.setDesignation(request.designation().trim());
    }
}
