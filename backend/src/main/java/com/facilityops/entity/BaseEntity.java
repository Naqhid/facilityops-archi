package com.facilityops.entity;

import jakarta.persistence.Column;
import jakarta.persistence.MappedSuperclass;
import java.time.LocalDateTime;
import lombok.Getter;
import lombok.Setter;
import org.hibernate.annotations.Generated;
import org.hibernate.generator.EventType;

/**
 * Adds created_at / updated_at to every table that has them.
 * The database is the single source of truth: created_at comes from the column default
 * and updated_at from the BEFORE UPDATE trigger (see 02_schema.sql). Hibernate never writes
 * these columns; it reads the generated values back after an insert or update.
 */
@Getter
@Setter
@MappedSuperclass
public abstract class BaseEntity {

    @Generated(event = EventType.INSERT)
    @Column(name = "created_at", insertable = false, updatable = false)
    private LocalDateTime createdAt;

    @Generated(event = {EventType.INSERT, EventType.UPDATE})
    @Column(name = "updated_at", insertable = false, updatable = false)
    private LocalDateTime updatedAt;
}
