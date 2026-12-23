package com.facilityops.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;
import java.time.LocalDate;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

/**
 * Maps ASSET_ASSIGNMENTS. Rows are written only by the ASSIGN_ASSET and RETURN_ASSET procedures,
 * so this entity is used for reading. History is never updated or deleted from Java.
 */
@Getter
@Setter
@NoArgsConstructor
@Entity
@Table(name = "asset_assignments")
public class AssetAssignment extends BaseEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "assignment_id")
    private Long assignmentId;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "asset_id", nullable = false)
    private Asset asset;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "employee_id", nullable = false)
    private Employee employee;

    @Column(name = "assigned_date", nullable = false)
    private LocalDate assignedDate;

    /** NULL while the assignment is active. */
    @Column(name = "return_date")
    private LocalDate returnDate;

    @Column(name = "notes", length = 500)
    private String notes;

    public AssignmentStatus getStatus() {
        return returnDate == null ? AssignmentStatus.ACTIVE : AssignmentStatus.RETURNED;
    }
}
