package com.facilityops.service;

import com.facilityops.common.PageResponse;
import com.facilityops.common.PageableSupport;
import com.facilityops.dto.department.DepartmentRequest;
import com.facilityops.dto.department.DepartmentResponse;
import com.facilityops.entity.Department;
import com.facilityops.exception.BusinessRuleException;
import com.facilityops.exception.ResourceNotFoundException;
import com.facilityops.repository.DepartmentRepository;
import java.util.Locale;
import java.util.Set;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class DepartmentService {

    private final DepartmentRepository repository;

    private static final Set<String> SORTABLE = Set.of("departmentId", "deptCode", "name", "createdAt");

    public PageResponse<DepartmentResponse> search(String query, Pageable pageable) {
        String q = query == null ? "" : query.trim();
        Pageable safe = PageableSupport.restrictSort(pageable, SORTABLE);
        return PageResponse.from(repository.search(q, safe).map(DepartmentResponse::from));
    }

    public DepartmentResponse get(Long id) {
        return DepartmentResponse.from(find(id));
    }

    @Transactional
    public DepartmentResponse create(DepartmentRequest request) {
        String code = normalizeCode(request.deptCode());
        String name = request.name().trim();
        if (repository.existsByDeptCodeIgnoreCase(code)) {
            throw BusinessRuleException.conflict("Department code already exists: " + code);
        }
        if (repository.existsByNameIgnoreCase(name)) {
            throw BusinessRuleException.conflict("Department name already exists: " + name);
        }
        Department department = new Department();
        apply(department, code, name, request.description());
        return DepartmentResponse.from(repository.save(department));
    }

    @Transactional
    public DepartmentResponse update(Long id, DepartmentRequest request) {
        Department department = find(id);
        String code = normalizeCode(request.deptCode());
        String name = request.name().trim();
        if (repository.existsByDeptCodeIgnoreCaseAndDepartmentIdNot(code, id)) {
            throw BusinessRuleException.conflict("Department code already exists: " + code);
        }
        if (repository.existsByNameIgnoreCaseAndDepartmentIdNot(name, id)) {
            throw BusinessRuleException.conflict("Department name already exists: " + name);
        }
        apply(department, code, name, request.description());
        return DepartmentResponse.from(repository.saveAndFlush(department));
    }

    @Transactional
    public void delete(Long id) {
        Department department = find(id);
        repository.delete(department);
        // Flush now so a foreign key violation (ORA-02292) surfaces here and becomes HTTP 409.
        repository.flush();
    }

    private Department find(Long id) {
        return repository.findById(id).orElseThrow(() -> new ResourceNotFoundException("Department", id));
    }

    private static String normalizeCode(String code) {
        return code.trim().toUpperCase(Locale.ROOT);
    }

    private static void apply(Department department, String code, String name, String description) {
        department.setDeptCode(code);
        department.setName(name);
        department.setDescription(description == null || description.isBlank() ? null : description.trim());
    }
}
