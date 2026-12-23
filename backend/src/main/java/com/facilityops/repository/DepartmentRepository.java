package com.facilityops.repository;

import com.facilityops.entity.Department;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface DepartmentRepository extends JpaRepository<Department, Long> {

    @Query("""
            select d from Department d
            where lower(d.deptCode) like lower(concat('%', :q, '%'))
               or lower(d.name) like lower(concat('%', :q, '%'))
            """)
    Page<Department> search(@Param("q") String q, Pageable pageable);

    boolean existsByDeptCodeIgnoreCase(String deptCode);

    boolean existsByNameIgnoreCase(String name);

    boolean existsByDeptCodeIgnoreCaseAndDepartmentIdNot(String deptCode, Long departmentId);

    boolean existsByNameIgnoreCaseAndDepartmentIdNot(String name, Long departmentId);
}
