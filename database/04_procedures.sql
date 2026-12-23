-- =============================================================================
-- 04_procedures.sql
-- PL/SQL stored procedures. RUN AS: FACILITYOPS, after 02_schema.sql.
--
-- Procedures (in compile order):
--   LOG_ACTIVITY          helper, writes to activity_log
--   ADD_ASSET             create an asset after validating building / room
--   ASSIGN_ASSET          give an available asset to an active employee
--   RETURN_ASSET          close the active assignment (extra, completes the cycle)
--   CREATE_WORK_ORDER     convert an OPEN request into a work order
--   COMPLETE_WORK_ORDER   finish a work order, resolve its request (extra)
--
-- TRANSACTION POLICY
--   * These procedures never COMMIT. The caller owns the transaction: Spring's
--     @Transactional commits on success and rolls back on exception. In SQL
--     Developer, run COMMIT or ROLLBACK yourself after a manual test.
--   * Each procedure sets a SAVEPOINT first. If anything fails, it rolls back
--     to that savepoint, so a half-finished procedure never leaves partial
--     changes behind, then re-raises the error to the caller.
--
-- ERROR CODES (RAISE_APPLICATION_ERROR accepts -20000 to -20999)
--   20001 invalid input                  20004 duplicate asset code
--   20002 building not found             20005 invalid category / check violation
--   20003 room not in that building
--   20010 asset not found                20014 asset has no active assignment
--   20011 asset not available / already assigned
--   20012 employee not found or inactive 20015 return date before assigned date
--   20020 request not found              20023 technician not found or inactive
--   20021 request is not OPEN            20024 work description missing
--   20022 request already has a work order
--   20030 work order not found           20032 invalid cost
--   20031 work order cannot be completed (already completed or cancelled)
-- =============================================================================

-- -----------------------------------------------------------------------------
-- LOG_ACTIVITY: one place that writes the audit/activity trail.
-- -----------------------------------------------------------------------------
CREATE OR REPLACE PROCEDURE log_activity (
    p_entity_type  IN VARCHAR2,
    p_entity_id    IN NUMBER,
    p_action       IN VARCHAR2,
    p_description  IN VARCHAR2,
    p_performed_by IN VARCHAR2
) IS
BEGIN
    INSERT INTO activity_log (entity_type, entity_id, action, description, performed_by)
    VALUES (p_entity_type, p_entity_id, p_action, SUBSTR(p_description, 1, 500),
            NVL(p_performed_by, 'system'));
END log_activity;
/

-- -----------------------------------------------------------------------------
-- ADD_ASSET
-- Creates an asset with status AVAILABLE.
-- Validates: required fields, cost >= 0, building exists, and that the room (if
-- given) belongs to that building (a rule a plain foreign key cannot express).
-- OUT p_asset_id: the generated primary key (via INSERT ... RETURNING INTO).
-- -----------------------------------------------------------------------------
CREATE OR REPLACE PROCEDURE add_asset (
    p_asset_code    IN  VARCHAR2,
    p_name          IN  VARCHAR2,
    p_category      IN  VARCHAR2,
    p_purchase_date IN  DATE,
    p_cost          IN  NUMBER,
    p_building_id   IN  NUMBER,
    p_room_id       IN  NUMBER   DEFAULT NULL,
    p_performed_by  IN  VARCHAR2 DEFAULT 'system',
    p_asset_id      OUT NUMBER
) IS
    v_count          NUMBER;
    v_code           assets.asset_code%TYPE;
    e_check_violated EXCEPTION;
    PRAGMA EXCEPTION_INIT (e_check_violated, -2290);   -- ORA-02290 check constraint
BEGIN
    SAVEPOINT sp_add_asset;

    IF TRIM(p_asset_code) IS NULL OR TRIM(p_name) IS NULL OR TRIM(p_category) IS NULL
       OR p_cost IS NULL OR p_cost < 0 OR p_building_id IS NULL THEN
        RAISE_APPLICATION_ERROR(-20001,
            'Asset code, name, category, building and a non-negative cost are required.');
    END IF;

    SELECT COUNT(*) INTO v_count FROM buildings WHERE building_id = p_building_id;
    IF v_count = 0 THEN
        RAISE_APPLICATION_ERROR(-20002, 'Building ' || p_building_id || ' does not exist.');
    END IF;

    IF p_room_id IS NOT NULL THEN
        SELECT COUNT(*)
          INTO v_count
          FROM rooms r
          JOIN floors f ON f.floor_id = r.floor_id
         WHERE r.room_id = p_room_id
           AND f.building_id = p_building_id;
        IF v_count = 0 THEN
            RAISE_APPLICATION_ERROR(-20003,
                'Room ' || p_room_id || ' does not exist in building ' || p_building_id || '.');
        END IF;
    END IF;

    v_code := UPPER(TRIM(p_asset_code));

    INSERT INTO assets (asset_code, name, category, purchase_date, cost, status, building_id, room_id)
    VALUES (v_code, TRIM(p_name), UPPER(TRIM(p_category)), p_purchase_date, p_cost,
            'AVAILABLE', p_building_id, p_room_id)
    RETURNING asset_id INTO p_asset_id;

    log_activity('ASSET', p_asset_id, 'CREATED',
                 'Asset ' || v_code || ' (' || TRIM(p_name) || ') added', p_performed_by);

EXCEPTION
    WHEN DUP_VAL_ON_INDEX THEN
        ROLLBACK TO SAVEPOINT sp_add_asset;
        p_asset_id := NULL;
        RAISE_APPLICATION_ERROR(-20004, 'Asset code ' || v_code || ' already exists.');
    WHEN e_check_violated THEN
        ROLLBACK TO SAVEPOINT sp_add_asset;
        p_asset_id := NULL;
        RAISE_APPLICATION_ERROR(-20005, 'Invalid category or value rejected by a table constraint.');
    WHEN OTHERS THEN
        ROLLBACK TO SAVEPOINT sp_add_asset;
        p_asset_id := NULL;
        RAISE;   -- re-raise unchanged (keeps our -200xx codes and the original ORA- error)
END add_asset;
/

-- -----------------------------------------------------------------------------
-- ASSIGN_ASSET
-- Gives an AVAILABLE asset to an ACTIVE employee in one atomic unit:
--   1. lock the asset row (SELECT ... FOR UPDATE) so two users cannot assign it
--      at the same moment
--   2. check asset status and employee status
--   3. INSERT the assignment row
--   4. UPDATE assets.status to ASSIGNED
--   5. write the activity log
-- The unique index uq_asg_one_active_per_asset is a second line of defence.
-- -----------------------------------------------------------------------------
CREATE OR REPLACE PROCEDURE assign_asset (
    p_asset_id      IN  NUMBER,
    p_employee_id   IN  NUMBER,
    p_assigned_date IN  DATE     DEFAULT NULL,
    p_notes         IN  VARCHAR2 DEFAULT NULL,
    p_performed_by  IN  VARCHAR2 DEFAULT 'system',
    p_assignment_id OUT NUMBER
) IS
    v_asset_code  assets.asset_code%TYPE;
    v_asset_stat  assets.status%TYPE;
    v_emp_code    employees.employee_code%TYPE;
    v_emp_stat    employees.status%TYPE;
    v_date        DATE := TRUNC(NVL(p_assigned_date, SYSDATE));
BEGIN
    SAVEPOINT sp_assign_asset;

    BEGIN
        SELECT asset_code, status
          INTO v_asset_code, v_asset_stat
          FROM assets
         WHERE asset_id = p_asset_id
           FOR UPDATE;
    EXCEPTION
        WHEN NO_DATA_FOUND THEN
            RAISE_APPLICATION_ERROR(-20010, 'Asset ' || p_asset_id || ' does not exist.');
    END;

    IF v_asset_stat <> 'AVAILABLE' THEN
        RAISE_APPLICATION_ERROR(-20011,
            'Asset ' || v_asset_code || ' cannot be assigned. Current status: ' || v_asset_stat || '.');
    END IF;

    BEGIN
        SELECT employee_code, status
          INTO v_emp_code, v_emp_stat
          FROM employees
         WHERE employee_id = p_employee_id;
    EXCEPTION
        WHEN NO_DATA_FOUND THEN
            RAISE_APPLICATION_ERROR(-20012, 'Employee ' || p_employee_id || ' does not exist.');
    END;

    IF v_emp_stat <> 'ACTIVE' THEN
        RAISE_APPLICATION_ERROR(-20012, 'Employee ' || v_emp_code || ' is not active.');
    END IF;

    INSERT INTO asset_assignments (asset_id, employee_id, assigned_date, notes)
    VALUES (p_asset_id, p_employee_id, v_date, p_notes)
    RETURNING assignment_id INTO p_assignment_id;

    UPDATE assets SET status = 'ASSIGNED' WHERE asset_id = p_asset_id;

    log_activity('ASSET', p_asset_id, 'ASSIGNED',
                 'Asset ' || v_asset_code || ' assigned to ' || v_emp_code, p_performed_by);

EXCEPTION
    WHEN DUP_VAL_ON_INDEX THEN
        ROLLBACK TO SAVEPOINT sp_assign_asset;
        p_assignment_id := NULL;
        RAISE_APPLICATION_ERROR(-20011, 'Asset ' || p_asset_id || ' already has an active assignment.');
    WHEN OTHERS THEN
        ROLLBACK TO SAVEPOINT sp_assign_asset;
        p_assignment_id := NULL;
        RAISE;
END assign_asset;
/

-- -----------------------------------------------------------------------------
-- RETURN_ASSET (extra)
-- Closes the active assignment (sets return_date) and makes the asset
-- AVAILABLE again. History rows are kept, never deleted.
-- -----------------------------------------------------------------------------
CREATE OR REPLACE PROCEDURE return_asset (
    p_asset_id      IN  NUMBER,
    p_return_date   IN  DATE     DEFAULT NULL,
    p_performed_by  IN  VARCHAR2 DEFAULT 'system',
    p_assignment_id OUT NUMBER
) IS
    v_assigned_date asset_assignments.assigned_date%TYPE;
    v_date          DATE := TRUNC(NVL(p_return_date, SYSDATE));
    v_asset_code    assets.asset_code%TYPE;
BEGIN
    SAVEPOINT sp_return_asset;

    BEGIN
        SELECT assignment_id, assigned_date
          INTO p_assignment_id, v_assigned_date
          FROM asset_assignments
         WHERE asset_id = p_asset_id
           AND return_date IS NULL
           FOR UPDATE;
    EXCEPTION
        WHEN NO_DATA_FOUND THEN
            RAISE_APPLICATION_ERROR(-20014, 'Asset ' || p_asset_id || ' has no active assignment.');
    END;

    IF v_date < v_assigned_date THEN
        RAISE_APPLICATION_ERROR(-20015, 'Return date cannot be before the assigned date.');
    END IF;

    UPDATE asset_assignments SET return_date = v_date WHERE assignment_id = p_assignment_id;

    UPDATE assets SET status = 'AVAILABLE'
     WHERE asset_id = p_asset_id AND status = 'ASSIGNED'
    RETURNING asset_code INTO v_asset_code;

    log_activity('ASSET', p_asset_id, 'RETURNED',
                 'Asset ' || v_asset_code || ' returned', p_performed_by);

EXCEPTION
    WHEN OTHERS THEN
        ROLLBACK TO SAVEPOINT sp_return_asset;
        p_assignment_id := NULL;
        RAISE;
END return_asset;
/

-- -----------------------------------------------------------------------------
-- CREATE_WORK_ORDER
-- Converts an OPEN maintenance request into a work order:
--   1. lock the request row, require status OPEN, require no existing work order
--   2. require an ACTIVE technician
--   3. generate wo_number (WO-<year>-<sequence>)
--   4. INSERT the work order (status PENDING)
--   5. set the request to IN_PROGRESS
--   6. if the request names an AVAILABLE asset, mark it UNDER_MAINTENANCE
--      (an ASSIGNED asset keeps its status so assignment data stays valid)
-- -----------------------------------------------------------------------------
CREATE OR REPLACE PROCEDURE create_work_order (
    p_request_id       IN  NUMBER,
    p_assigned_to      IN  NUMBER,
    p_work_description IN  VARCHAR2,
    p_scheduled_date   IN  DATE     DEFAULT NULL,
    p_performed_by     IN  VARCHAR2 DEFAULT 'system',
    p_work_order_id    OUT NUMBER,
    p_wo_number        OUT VARCHAR2
) IS
    v_req_no    maintenance_requests.request_no%TYPE;
    v_req_stat  maintenance_requests.status%TYPE;
    v_asset_id  maintenance_requests.asset_id%TYPE;
    v_tech_stat employees.status%TYPE;
    v_count     NUMBER;
BEGIN
    SAVEPOINT sp_create_wo;

    IF TRIM(p_work_description) IS NULL THEN
        RAISE_APPLICATION_ERROR(-20024, 'A work description is required.');
    END IF;

    BEGIN
        SELECT request_no, status, asset_id
          INTO v_req_no, v_req_stat, v_asset_id
          FROM maintenance_requests
         WHERE request_id = p_request_id
           FOR UPDATE;
    EXCEPTION
        WHEN NO_DATA_FOUND THEN
            RAISE_APPLICATION_ERROR(-20020, 'Maintenance request ' || p_request_id || ' does not exist.');
    END;

    IF v_req_stat <> 'OPEN' THEN
        RAISE_APPLICATION_ERROR(-20021,
            'Request ' || v_req_no || ' must be OPEN to create a work order. Current status: '
            || v_req_stat || '.');
    END IF;

    SELECT COUNT(*) INTO v_count FROM work_orders WHERE request_id = p_request_id;
    IF v_count > 0 THEN
        RAISE_APPLICATION_ERROR(-20022, 'Request ' || v_req_no || ' already has a work order.');
    END IF;

    BEGIN
        SELECT status INTO v_tech_stat FROM employees WHERE employee_id = p_assigned_to;
    EXCEPTION
        WHEN NO_DATA_FOUND THEN
            RAISE_APPLICATION_ERROR(-20023, 'Technician ' || p_assigned_to || ' does not exist.');
    END;
    IF v_tech_stat <> 'ACTIVE' THEN
        RAISE_APPLICATION_ERROR(-20023, 'Technician ' || p_assigned_to || ' is not active.');
    END IF;

    p_wo_number := 'WO-' || TO_CHAR(SYSDATE, 'YYYY') || '-'
                   || LPAD(seq_work_order_no.NEXTVAL, 4, '0');

    INSERT INTO work_orders (wo_number, request_id, assigned_to, work_description,
                             status, scheduled_date)
    VALUES (p_wo_number, p_request_id, p_assigned_to, TRIM(p_work_description),
            'PENDING', p_scheduled_date)
    RETURNING work_order_id INTO p_work_order_id;

    UPDATE maintenance_requests SET status = 'IN_PROGRESS' WHERE request_id = p_request_id;

    IF v_asset_id IS NOT NULL THEN
        UPDATE assets SET status = 'UNDER_MAINTENANCE'
         WHERE asset_id = v_asset_id AND status = 'AVAILABLE';
    END IF;

    log_activity('WORK_ORDER', p_work_order_id, 'CREATED',
                 'Work order ' || p_wo_number || ' created for ' || v_req_no, p_performed_by);

EXCEPTION
    WHEN DUP_VAL_ON_INDEX THEN
        ROLLBACK TO SAVEPOINT sp_create_wo;
        p_work_order_id := NULL;
        p_wo_number     := NULL;
        RAISE_APPLICATION_ERROR(-20022, 'A work order already exists for request ' || p_request_id || '.');
    WHEN OTHERS THEN
        ROLLBACK TO SAVEPOINT sp_create_wo;
        p_work_order_id := NULL;
        p_wo_number     := NULL;
        RAISE;
END create_work_order;
/

-- -----------------------------------------------------------------------------
-- COMPLETE_WORK_ORDER (extra)
-- Marks a PENDING / IN_PROGRESS work order COMPLETED with its final cost and
-- today's completion date, sets the request to RESOLVED, and releases the asset
-- if it was UNDER_MAINTENANCE.
-- -----------------------------------------------------------------------------
CREATE OR REPLACE PROCEDURE complete_work_order (
    p_work_order_id IN NUMBER,
    p_cost          IN NUMBER,
    p_performed_by  IN VARCHAR2 DEFAULT 'system'
) IS
    v_wo_number  work_orders.wo_number%TYPE;
    v_wo_stat    work_orders.status%TYPE;
    v_request_id work_orders.request_id%TYPE;
    v_asset_id   maintenance_requests.asset_id%TYPE;
BEGIN
    SAVEPOINT sp_complete_wo;

    IF p_cost IS NULL OR p_cost < 0 THEN
        RAISE_APPLICATION_ERROR(-20032, 'Cost must be zero or greater.');
    END IF;

    BEGIN
        SELECT wo_number, status, request_id
          INTO v_wo_number, v_wo_stat, v_request_id
          FROM work_orders
         WHERE work_order_id = p_work_order_id
           FOR UPDATE;
    EXCEPTION
        WHEN NO_DATA_FOUND THEN
            RAISE_APPLICATION_ERROR(-20030, 'Work order ' || p_work_order_id || ' does not exist.');
    END;

    IF v_wo_stat NOT IN ('PENDING', 'IN_PROGRESS') THEN
        RAISE_APPLICATION_ERROR(-20031,
            'Work order ' || v_wo_number || ' cannot be completed. Current status: ' || v_wo_stat || '.');
    END IF;

    UPDATE work_orders
       SET status = 'COMPLETED', completion_date = TRUNC(SYSDATE), cost = p_cost
     WHERE work_order_id = p_work_order_id;

    UPDATE maintenance_requests
       SET status = 'RESOLVED', resolved_at = SYSTIMESTAMP
     WHERE request_id = v_request_id
    RETURNING asset_id INTO v_asset_id;

    IF v_asset_id IS NOT NULL THEN
        UPDATE assets SET status = 'AVAILABLE'
         WHERE asset_id = v_asset_id AND status = 'UNDER_MAINTENANCE';
    END IF;

    log_activity('WORK_ORDER', p_work_order_id, 'COMPLETED',
                 'Work order ' || v_wo_number || ' completed', p_performed_by);

EXCEPTION
    WHEN OTHERS THEN
        ROLLBACK TO SAVEPOINT sp_complete_wo;
        RAISE;
END complete_work_order;
/

-- =============================================================================
-- CHECK COMPILATION: this query must return no rows.
-- If it returns rows, run SHOW ERRORS (SQL*Plus/SQLcl) or open the procedure in
-- SQL Developer to see the compile error.
-- =============================================================================
SELECT name, type, line, text FROM user_errors ORDER BY name, sequence;

-- =============================================================================
-- MANUAL TEST SCRIPT (optional; run block by block in SQL Developer / SQLcl)
-- Everything is rolled back at the end, so the sample data stays unchanged.
-- =============================================================================
-- SET SERVEROUTPUT ON
-- DECLARE
--     v_building NUMBER; v_emp NUMBER; v_tech NUMBER; v_req NUMBER;
--     v_asset_id NUMBER; v_asg_id NUMBER; v_wo_id NUMBER; v_wo_no VARCHAR2(20);
-- BEGIN
--     SELECT building_id INTO v_building FROM buildings WHERE building_code = 'HQ';
--     SELECT employee_id INTO v_emp  FROM employees WHERE employee_code = 'EMP-004';
--     SELECT employee_id INTO v_tech FROM employees WHERE employee_code = 'EMP-002';
--     SELECT request_id  INTO v_req  FROM maintenance_requests WHERE request_no = 'MR-2026-0007';
--
--     add_asset('AST-9001', 'Test Monitor', 'IT_EQUIPMENT', DATE '2026-12-01', 15000,
--               v_building, NULL, 'tester', v_asset_id);
--     DBMS_OUTPUT.PUT_LINE('Asset id: ' || v_asset_id);
--
--     assign_asset(v_asset_id, v_emp, NULL, 'test', 'tester', v_asg_id);
--     DBMS_OUTPUT.PUT_LINE('Assignment id: ' || v_asg_id);
--
--     create_work_order(v_req, v_tech, 'Seal ceiling leak and repaint', NULL,
--                       'tester', v_wo_id, v_wo_no);
--     DBMS_OUTPUT.PUT_LINE('Work order: ' || v_wo_no);
--
--     ROLLBACK;
-- END;
-- /
