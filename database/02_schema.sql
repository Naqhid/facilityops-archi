-- =============================================================================
-- 02_schema.sql
-- Tables, constraints, indexes, sequences and updated_at triggers.
--
-- RUN AS : FACILITYOPS (not SYSTEM)
-- Requires Oracle 12c or later (identity columns).
-- Tables are created parent-first so foreign keys can be defined inline.
-- =============================================================================

-- -----------------------------------------------------------------------------
-- OPTIONAL RESET (leave commented). Uncomment only to wipe and rebuild.
-- -----------------------------------------------------------------------------
-- DROP TABLE activity_log          CASCADE CONSTRAINTS PURGE;
-- DROP TABLE work_orders           CASCADE CONSTRAINTS PURGE;
-- DROP TABLE maintenance_requests  CASCADE CONSTRAINTS PURGE;
-- DROP TABLE asset_assignments     CASCADE CONSTRAINTS PURGE;
-- DROP TABLE assets                CASCADE CONSTRAINTS PURGE;
-- DROP TABLE rooms                 CASCADE CONSTRAINTS PURGE;
-- DROP TABLE floors                CASCADE CONSTRAINTS PURGE;
-- DROP TABLE buildings             CASCADE CONSTRAINTS PURGE;
-- DROP TABLE users                 CASCADE CONSTRAINTS PURGE;
-- DROP TABLE employees             CASCADE CONSTRAINTS PURGE;
-- DROP TABLE departments           CASCADE CONSTRAINTS PURGE;
-- DROP SEQUENCE seq_request_no;
-- DROP SEQUENCE seq_work_order_no;

-- =============================================================================
-- 1. DEPARTMENTS
-- =============================================================================
CREATE TABLE departments (
    department_id  NUMBER GENERATED ALWAYS AS IDENTITY,
    dept_code      VARCHAR2(20)   NOT NULL,
    name           VARCHAR2(100)  NOT NULL,
    description    VARCHAR2(500),
    created_at     TIMESTAMP DEFAULT SYSTIMESTAMP NOT NULL,
    updated_at     TIMESTAMP DEFAULT SYSTIMESTAMP NOT NULL,
    CONSTRAINT pk_departments      PRIMARY KEY (department_id),
    CONSTRAINT uq_departments_code UNIQUE (dept_code),
    CONSTRAINT uq_departments_name UNIQUE (name)
);

-- =============================================================================
-- 2. EMPLOYEES
-- =============================================================================
CREATE TABLE employees (
    employee_id    NUMBER GENERATED ALWAYS AS IDENTITY,
    employee_code  VARCHAR2(20)   NOT NULL,
    full_name      VARCHAR2(150)  NOT NULL,
    email          VARCHAR2(150)  NOT NULL,
    phone          VARCHAR2(30),
    department_id  NUMBER         NOT NULL,
    designation    VARCHAR2(100)  NOT NULL,
    status         VARCHAR2(10)   DEFAULT 'ACTIVE' NOT NULL,
    created_at     TIMESTAMP DEFAULT SYSTIMESTAMP NOT NULL,
    updated_at     TIMESTAMP DEFAULT SYSTIMESTAMP NOT NULL,
    CONSTRAINT pk_employees       PRIMARY KEY (employee_id),
    CONSTRAINT uq_employees_code  UNIQUE (employee_code),
    CONSTRAINT uq_employees_email UNIQUE (email),
    CONSTRAINT fk_employees_dept  FOREIGN KEY (department_id) REFERENCES departments (department_id),
    CONSTRAINT ck_employees_status CHECK (status IN ('ACTIVE', 'INACTIVE'))
);

-- =============================================================================
-- 3. USERS (application logins; optionally linked to an employee)
-- =============================================================================
CREATE TABLE users (
    user_id        NUMBER GENERATED ALWAYS AS IDENTITY,
    username       VARCHAR2(50)   NOT NULL,
    password_hash  VARCHAR2(100)  NOT NULL,
    full_name      VARCHAR2(150)  NOT NULL,
    email          VARCHAR2(150)  NOT NULL,
    role           VARCHAR2(20)   NOT NULL,
    employee_id    NUMBER,
    is_active      NUMBER(1)      DEFAULT 1 NOT NULL,
    created_at     TIMESTAMP DEFAULT SYSTIMESTAMP NOT NULL,
    updated_at     TIMESTAMP DEFAULT SYSTIMESTAMP NOT NULL,
    CONSTRAINT pk_users          PRIMARY KEY (user_id),
    CONSTRAINT uq_users_username UNIQUE (username),
    CONSTRAINT uq_users_email    UNIQUE (email),
    CONSTRAINT fk_users_employee FOREIGN KEY (employee_id) REFERENCES employees (employee_id),
    CONSTRAINT ck_users_role     CHECK (role IN ('ADMIN', 'MANAGER', 'TECHNICIAN', 'VIEWER')),
    CONSTRAINT ck_users_active   CHECK (is_active IN (0, 1))
);

-- =============================================================================
-- 4. BUILDINGS
-- =============================================================================
CREATE TABLE buildings (
    building_id    NUMBER GENERATED ALWAYS AS IDENTITY,
    building_code  VARCHAR2(20)   NOT NULL,
    name           VARCHAR2(150)  NOT NULL,
    address        VARCHAR2(300)  NOT NULL,
    description    VARCHAR2(1000),
    created_at     TIMESTAMP DEFAULT SYSTIMESTAMP NOT NULL,
    updated_at     TIMESTAMP DEFAULT SYSTIMESTAMP NOT NULL,
    CONSTRAINT pk_buildings      PRIMARY KEY (building_id),
    CONSTRAINT uq_buildings_code UNIQUE (building_code)
);

-- =============================================================================
-- 5. FLOORS
-- =============================================================================
CREATE TABLE floors (
    floor_id       NUMBER GENERATED ALWAYS AS IDENTITY,
    building_id    NUMBER        NOT NULL,
    floor_number   NUMBER(3)     NOT NULL,   -- 0 = ground, negative = basement
    description    VARCHAR2(300),
    created_at     TIMESTAMP DEFAULT SYSTIMESTAMP NOT NULL,
    updated_at     TIMESTAMP DEFAULT SYSTIMESTAMP NOT NULL,
    CONSTRAINT pk_floors          PRIMARY KEY (floor_id),
    CONSTRAINT fk_floors_building FOREIGN KEY (building_id) REFERENCES buildings (building_id),
    CONSTRAINT uq_floors_bld_no   UNIQUE (building_id, floor_number)
);

-- =============================================================================
-- 6. ROOMS
-- =============================================================================
CREATE TABLE rooms (
    room_id        NUMBER GENERATED ALWAYS AS IDENTITY,
    floor_id       NUMBER        NOT NULL,
    room_number    VARCHAR2(20)  NOT NULL,
    room_type      VARCHAR2(20)  NOT NULL,
    capacity       NUMBER(4)     DEFAULT 0 NOT NULL,
    status         VARCHAR2(20)  DEFAULT 'AVAILABLE' NOT NULL,
    created_at     TIMESTAMP DEFAULT SYSTIMESTAMP NOT NULL,
    updated_at     TIMESTAMP DEFAULT SYSTIMESTAMP NOT NULL,
    CONSTRAINT pk_rooms           PRIMARY KEY (room_id),
    CONSTRAINT fk_rooms_floor     FOREIGN KEY (floor_id) REFERENCES floors (floor_id),
    CONSTRAINT uq_rooms_floor_no  UNIQUE (floor_id, room_number),
    CONSTRAINT ck_rooms_type      CHECK (room_type IN ('OFFICE', 'MEETING', 'LAB', 'STORAGE', 'SERVER', 'OTHER')),
    CONSTRAINT ck_rooms_capacity  CHECK (capacity >= 0),
    CONSTRAINT ck_rooms_status    CHECK (status IN ('AVAILABLE', 'OCCUPIED', 'MAINTENANCE', 'UNAVAILABLE'))
);

-- =============================================================================
-- 7. ASSETS
-- building_id is mandatory, room_id is optional (e.g. a forklift belongs to a
-- building, not to one room). That the room belongs to the same building is
-- enforced by the ADD_ASSET procedure (and the Java service), because a plain
-- foreign key cannot express it.
-- =============================================================================
CREATE TABLE assets (
    asset_id       NUMBER GENERATED ALWAYS AS IDENTITY,
    asset_code     VARCHAR2(30)   NOT NULL,
    name           VARCHAR2(150)  NOT NULL,
    category       VARCHAR2(30)   NOT NULL,
    description    VARCHAR2(1000),
    purchase_date  DATE,
    cost           NUMBER(12,2)   DEFAULT 0 NOT NULL,
    status         VARCHAR2(20)   DEFAULT 'AVAILABLE' NOT NULL,
    building_id    NUMBER         NOT NULL,
    room_id        NUMBER,
    created_at     TIMESTAMP DEFAULT SYSTIMESTAMP NOT NULL,
    updated_at     TIMESTAMP DEFAULT SYSTIMESTAMP NOT NULL,
    CONSTRAINT pk_assets          PRIMARY KEY (asset_id),
    CONSTRAINT uq_assets_code     UNIQUE (asset_code),
    CONSTRAINT fk_assets_building FOREIGN KEY (building_id) REFERENCES buildings (building_id),
    CONSTRAINT fk_assets_room     FOREIGN KEY (room_id)     REFERENCES rooms (room_id),
    CONSTRAINT ck_assets_category CHECK (category IN
        ('IT_EQUIPMENT', 'FURNITURE', 'HVAC', 'ELECTRICAL', 'PLUMBING', 'VEHICLE', 'SAFETY', 'OTHER')),
    CONSTRAINT ck_assets_cost     CHECK (cost >= 0),
    CONSTRAINT ck_assets_status   CHECK (status IN ('AVAILABLE', 'ASSIGNED', 'UNDER_MAINTENANCE', 'RETIRED'))
);

-- =============================================================================
-- 8. ASSET_ASSIGNMENTS (one row per assignment = full history)
-- return_date IS NULL means the assignment is still active.
-- =============================================================================
CREATE TABLE asset_assignments (
    assignment_id  NUMBER GENERATED ALWAYS AS IDENTITY,
    asset_id       NUMBER        NOT NULL,
    employee_id    NUMBER        NOT NULL,
    assigned_date  DATE          DEFAULT TRUNC(SYSDATE) NOT NULL,
    return_date    DATE,
    notes          VARCHAR2(500),
    created_at     TIMESTAMP DEFAULT SYSTIMESTAMP NOT NULL,
    updated_at     TIMESTAMP DEFAULT SYSTIMESTAMP NOT NULL,
    CONSTRAINT pk_asset_assignments  PRIMARY KEY (assignment_id),
    CONSTRAINT fk_asg_asset          FOREIGN KEY (asset_id)    REFERENCES assets (asset_id),
    CONSTRAINT fk_asg_employee       FOREIGN KEY (employee_id) REFERENCES employees (employee_id),
    CONSTRAINT ck_asg_dates          CHECK (return_date IS NULL OR return_date >= assigned_date)
);

-- =============================================================================
-- 9. MAINTENANCE_REQUESTS
-- =============================================================================
CREATE TABLE maintenance_requests (
    request_id     NUMBER GENERATED ALWAYS AS IDENTITY,
    request_no     VARCHAR2(20)   NOT NULL,       -- e.g. MR-2026-0001
    title          VARCHAR2(200)  NOT NULL,
    description    VARCHAR2(2000),
    building_id    NUMBER         NOT NULL,
    room_id        NUMBER,
    asset_id       NUMBER,
    requested_by   NUMBER         NOT NULL,       -- employee
    priority       VARCHAR2(10)   DEFAULT 'MEDIUM' NOT NULL,
    status         VARCHAR2(15)   DEFAULT 'OPEN'   NOT NULL,
    resolved_at    TIMESTAMP,
    created_at     TIMESTAMP DEFAULT SYSTIMESTAMP NOT NULL,
    updated_at     TIMESTAMP DEFAULT SYSTIMESTAMP NOT NULL,
    CONSTRAINT pk_maint_requests   PRIMARY KEY (request_id),
    CONSTRAINT uq_maint_req_no     UNIQUE (request_no),
    CONSTRAINT fk_mr_building      FOREIGN KEY (building_id)  REFERENCES buildings (building_id),
    CONSTRAINT fk_mr_room          FOREIGN KEY (room_id)      REFERENCES rooms (room_id),
    CONSTRAINT fk_mr_asset         FOREIGN KEY (asset_id)     REFERENCES assets (asset_id),
    CONSTRAINT fk_mr_requested_by  FOREIGN KEY (requested_by) REFERENCES employees (employee_id),
    CONSTRAINT ck_mr_priority      CHECK (priority IN ('LOW', 'MEDIUM', 'HIGH', 'CRITICAL')),
    CONSTRAINT ck_mr_status        CHECK (status IN ('OPEN', 'IN_PROGRESS', 'RESOLVED', 'CLOSED'))
);

-- =============================================================================
-- 10. WORK_ORDERS (one work order per maintenance request)
-- =============================================================================
CREATE TABLE work_orders (
    work_order_id    NUMBER GENERATED ALWAYS AS IDENTITY,
    wo_number        VARCHAR2(20)   NOT NULL,     -- e.g. WO-2026-0001
    request_id       NUMBER         NOT NULL,
    assigned_to      NUMBER         NOT NULL,     -- technician (employee)
    work_description VARCHAR2(2000) NOT NULL,
    status           VARCHAR2(15)   DEFAULT 'PENDING' NOT NULL,
    scheduled_date   DATE,
    completion_date  DATE,
    cost             NUMBER(12,2),
    created_at       TIMESTAMP DEFAULT SYSTIMESTAMP NOT NULL,
    updated_at       TIMESTAMP DEFAULT SYSTIMESTAMP NOT NULL,
    CONSTRAINT pk_work_orders      PRIMARY KEY (work_order_id),
    CONSTRAINT uq_wo_number        UNIQUE (wo_number),
    CONSTRAINT uq_wo_request       UNIQUE (request_id),
    CONSTRAINT fk_wo_request       FOREIGN KEY (request_id)  REFERENCES maintenance_requests (request_id),
    CONSTRAINT fk_wo_technician    FOREIGN KEY (assigned_to) REFERENCES employees (employee_id),
    CONSTRAINT ck_wo_status        CHECK (status IN ('PENDING', 'IN_PROGRESS', 'COMPLETED', 'CANCELLED')),
    CONSTRAINT ck_wo_cost          CHECK (cost IS NULL OR cost >= 0),
    CONSTRAINT ck_wo_completed     CHECK (status <> 'COMPLETED'
                                          OR (completion_date IS NOT NULL AND cost IS NOT NULL))
);

-- =============================================================================
-- 11. ACTIVITY_LOG (feeds the dashboard "Recent activities")
-- Written by the PL/SQL procedures through LOG_ACTIVITY. No updated_at: rows
-- are never changed.
-- =============================================================================
CREATE TABLE activity_log (
    activity_id    NUMBER GENERATED ALWAYS AS IDENTITY,
    entity_type    VARCHAR2(30)   NOT NULL,
    entity_id      NUMBER,
    action         VARCHAR2(30)   NOT NULL,
    description    VARCHAR2(500)  NOT NULL,
    performed_by   VARCHAR2(50)   DEFAULT 'system' NOT NULL,
    created_at     TIMESTAMP DEFAULT SYSTIMESTAMP NOT NULL,
    CONSTRAINT pk_activity_log PRIMARY KEY (activity_id)
);

-- =============================================================================
-- SEQUENCES for human-readable numbers (request_no, wo_number).
-- They start at 1000 so the sample data (0001-0008) never collides with
-- numbers generated later.
-- =============================================================================
CREATE SEQUENCE seq_request_no    START WITH 1000 INCREMENT BY 1 NOCACHE NOCYCLE;
CREATE SEQUENCE seq_work_order_no START WITH 1000 INCREMENT BY 1 NOCACHE NOCYCLE;

-- =============================================================================
-- INDEXES
-- Oracle indexes primary keys and UNIQUE constraints automatically, but NOT
-- foreign key columns. Index the FKs that are joined or filtered often.
-- (uq_floors_bld_no already covers floors.building_id, and uq_rooms_floor_no
--  already covers rooms.floor_id, because they are the leading column.)
-- =============================================================================
CREATE INDEX ix_employees_dept        ON employees (department_id);
CREATE INDEX ix_users_employee        ON users (employee_id);

CREATE INDEX ix_assets_building       ON assets (building_id);
CREATE INDEX ix_assets_room           ON assets (room_id);
CREATE INDEX ix_assets_category       ON assets (category);
CREATE INDEX ix_assets_status         ON assets (status);

CREATE INDEX ix_asg_asset             ON asset_assignments (asset_id);
CREATE INDEX ix_asg_employee          ON asset_assignments (employee_id);

CREATE INDEX ix_mr_building           ON maintenance_requests (building_id);
CREATE INDEX ix_mr_room               ON maintenance_requests (room_id);
CREATE INDEX ix_mr_asset              ON maintenance_requests (asset_id);
CREATE INDEX ix_mr_requested_by       ON maintenance_requests (requested_by);
CREATE INDEX ix_mr_status_priority    ON maintenance_requests (status, priority);

CREATE INDEX ix_wo_technician         ON work_orders (assigned_to);
CREATE INDEX ix_wo_status             ON work_orders (status);

CREATE INDEX ix_activity_created      ON activity_log (created_at);

-- Business rule enforced by the database: an asset can have at most ONE active
-- assignment. A function-based unique index yields asset_id only for rows with
-- return_date IS NULL; NULLs are not indexed, so returned rows are ignored.
CREATE UNIQUE INDEX uq_asg_one_active_per_asset
    ON asset_assignments (CASE WHEN return_date IS NULL THEN asset_id END);

-- =============================================================================
-- updated_at TRIGGERS
-- One BEFORE UPDATE trigger per table, generated in a loop with dynamic SQL
-- (EXECUTE IMMEDIATE) so the logic is written once.
-- =============================================================================
BEGIN
    FOR t IN (
        SELECT table_name
        FROM   user_tables
        WHERE  table_name IN ('DEPARTMENTS', 'EMPLOYEES', 'USERS', 'BUILDINGS', 'FLOORS',
                              'ROOMS', 'ASSETS', 'ASSET_ASSIGNMENTS',
                              'MAINTENANCE_REQUESTS', 'WORK_ORDERS')
    ) LOOP
        EXECUTE IMMEDIATE
            'CREATE OR REPLACE TRIGGER trg_' || t.table_name || '_upd '
            || 'BEFORE UPDATE ON ' || t.table_name || ' '
            || 'FOR EACH ROW '
            || 'BEGIN :NEW.updated_at := SYSTIMESTAMP; END;';
    END LOOP;
END;
/

-- =============================================================================
-- VERIFY: expect 11 tables, 2 sequences, 10 triggers, no INVALID objects.
-- =============================================================================
SELECT table_name FROM user_tables ORDER BY table_name;
SELECT sequence_name FROM user_sequences ORDER BY sequence_name;
SELECT trigger_name, status FROM user_triggers ORDER BY trigger_name;
