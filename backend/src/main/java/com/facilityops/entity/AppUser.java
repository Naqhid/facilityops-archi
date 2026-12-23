package com.facilityops.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Convert;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;
import org.hibernate.type.NumericBooleanConverter;

/** Maps the USERS table (named AppUser to avoid clashing with Spring Security's User). */
@Getter
@Setter
@NoArgsConstructor
@Entity
@Table(name = "users")
public class AppUser extends BaseEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "user_id")
    private Long userId;

    @Column(name = "username", nullable = false, length = 50)
    private String username;

    @Column(name = "password_hash", nullable = false, length = 100)
    private String passwordHash;

    @Column(name = "full_name", nullable = false, length = 150)
    private String fullName;

    @Column(name = "email", nullable = false, length = 150)
    private String email;

    @Enumerated(EnumType.STRING)
    @Column(name = "role", nullable = false, length = 20)
    private UserRole role;

    @Column(name = "employee_id")
    private Long employeeId;

    // NUMBER(1) 0/1 column. The converter keeps this independent of the Oracle version
    // (23ai has a native BOOLEAN, older versions do not).
    @Convert(converter = NumericBooleanConverter.class)
    @Column(name = "is_active", nullable = false)
    private boolean active;
}
