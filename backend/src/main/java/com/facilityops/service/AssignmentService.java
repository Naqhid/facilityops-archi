package com.facilityops.service;

import com.facilityops.common.PageResponse;
import com.facilityops.common.PageableSupport;
import com.facilityops.dto.assignment.AssignAssetRequest;
import com.facilityops.dto.assignment.AssignmentResponse;
import com.facilityops.dto.assignment.ReturnAssetRequest;
import com.facilityops.entity.AssetAssignment;
import com.facilityops.entity.AssignmentStatus;
import com.facilityops.exception.BusinessRuleException;
import com.facilityops.exception.OracleProcedureErrors;
import com.facilityops.exception.ResourceNotFoundException;
import com.facilityops.repository.AssetAssignmentRepository;
import com.facilityops.repository.AssignmentProcedureRepository;
import com.facilityops.repository.AssignmentSpecifications;
import java.time.LocalDate;
import java.util.Set;
import lombok.RequiredArgsConstructor;
import org.springframework.dao.DataAccessException;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * Assignments are created and closed only through the ASSIGN_ASSET and RETURN_ASSET stored
 * procedures, which check the business rules, change the asset status and write the activity log
 * in one database call. History rows are never updated or deleted from Java.
 */
@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class AssignmentService {

    private static final Set<String> SORTABLE = Set.of(
            "assignmentId", "assignedDate", "returnDate", "createdAt",
            "asset.assetCode", "asset.name", "employee.employeeCode", "employee.fullName");

    private final AssetAssignmentRepository repository;
    private final AssignmentProcedureRepository procedures;

    public PageResponse<AssignmentResponse> search(
            Long employeeId, Long assetId, AssignmentStatus status, String q, Pageable pageable) {
        Pageable safe = PageableSupport.restrictSort(pageable, SORTABLE);
        return PageResponse.from(
                repository.findAll(AssignmentSpecifications.filter(employeeId, assetId, status, q), safe)
                        .map(AssignmentResponse::from));
    }

    public AssignmentResponse get(Long id) {
        return AssignmentResponse.from(find(id));
    }

    @Transactional
    public AssignmentResponse assign(AssignAssetRequest request, String performedBy) {
        long assignmentId;
        try {
            assignmentId = procedures.assignAsset(
                    request.assetId(), request.employeeId(), request.assignedDate(), blankToNull(request.notes()), performedBy);
        } catch (DataAccessException ex) {
            throw OracleProcedureErrors.translate(ex);
        }
        return AssignmentResponse.from(find(assignmentId));
    }

    @Transactional
    public AssignmentResponse returnAsset(Long assignmentId, ReturnAssetRequest request, String performedBy) {
        // Plain id lookup (no entity loaded), then the procedure changes the rows in the database.
        Long assetId = repository.findActiveAssetId(assignmentId).orElseThrow(() -> notActive(assignmentId));
        LocalDate returnDate = request == null ? null : request.returnDate();

        try {
            procedures.returnAsset(assetId, returnDate, performedBy);
        } catch (DataAccessException ex) {
            throw OracleProcedureErrors.translate(ex);
        }
        // Read after the procedure so the response shows the return date and the updated rows.
        return AssignmentResponse.from(find(assignmentId));
    }

    private AssetAssignment find(Long id) {
        return repository.findById(id).orElseThrow(() -> new ResourceNotFoundException("Assignment", id));
    }

    /** 404 when the assignment does not exist, 409 when it was already returned. */
    private RuntimeException notActive(Long assignmentId) {
        return repository.existsById(assignmentId)
                ? BusinessRuleException.conflict("This assignment has already been returned.")
                : new ResourceNotFoundException("Assignment", assignmentId);
    }

    private static String blankToNull(String value) {
        return value == null || value.isBlank() ? null : value.trim();
    }
}
