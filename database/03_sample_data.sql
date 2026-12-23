-- =============================================================================
-- 03_sample_data.sql
-- Realistic demo data. RUN AS: FACILITYOPS, after 02_schema.sql.
--
-- Identity columns are GENERATED ALWAYS, so ids cannot be supplied. Child rows
-- find their parent ids by joining on business keys (building_code,
-- employee_code, asset_code, request_no) instead of hard-coding numbers.
--
-- Sample data is inserted directly, not through the procedures in
-- 04_procedures.sql, so it must stay consistent with their rules:
--   * asset status ASSIGNED          <=> it has an active assignment
--   * asset status UNDER_MAINTENANCE <=> its request has an open work order
--   * request IN_PROGRESS            <=> its work order is PENDING / IN_PROGRESS
--   * request RESOLVED               <=> its work order is COMPLETED
-- Room numbers are unique within a building in this data set.
-- =============================================================================

-- ---------------------------------------------------------------- DEPARTMENTS
INSERT INTO departments (dept_code, name, description) VALUES
    ('FAC', 'Facilities Management', 'Buildings, maintenance and assets');
INSERT INTO departments (dept_code, name, description) VALUES
    ('IT',  'Information Technology', 'Systems, networks and end-user support');
INSERT INTO departments (dept_code, name, description) VALUES
    ('HR',  'Human Resources', 'Recruitment, payroll and employee relations');
INSERT INTO departments (dept_code, name, description) VALUES
    ('FIN', 'Finance', 'Accounting, budgeting and procurement');
INSERT INTO departments (dept_code, name, description) VALUES
    ('OPS', 'Operations', 'Warehouse, logistics and day-to-day operations');

-- ------------------------------------------------------------------ EMPLOYEES
INSERT INTO employees (employee_code, full_name, email, phone, department_id, designation, status)
SELECT v.ecode, v.ename, v.email, v.phone, d.department_id, v.desig, 'ACTIVE'
FROM (
    SELECT 'EMP-001' ecode, 'Priya Sharma'  ename, 'priya.sharma@facilityops.example'  email, '+91-98450-10001' phone, 'FAC' dcode, 'Facilities Manager'        desig FROM dual UNION ALL
    SELECT 'EMP-002', 'Rahul Verma',   'rahul.verma@facilityops.example',   '+91-98450-10002', 'FAC', 'Maintenance Technician'  FROM dual UNION ALL
    SELECT 'EMP-003', 'Anita Desai',   'anita.desai@facilityops.example',   '+91-98450-10003', 'FAC', 'Electrician'             FROM dual UNION ALL
    SELECT 'EMP-004', 'Karan Mehta',   'karan.mehta@facilityops.example',   '+91-98450-10004', 'IT',  'IT Support Engineer'     FROM dual UNION ALL
    SELECT 'EMP-005', 'Sneha Iyer',    'sneha.iyer@facilityops.example',    '+91-98450-10005', 'IT',  'Systems Administrator'   FROM dual UNION ALL
    SELECT 'EMP-006', 'Vikram Singh',  'vikram.singh@facilityops.example',  '+91-98450-10006', 'HR',  'HR Manager'              FROM dual UNION ALL
    SELECT 'EMP-007', 'Meera Nair',    'meera.nair@facilityops.example',    '+91-98450-10007', 'FIN', 'Senior Accountant'       FROM dual UNION ALL
    SELECT 'EMP-008', 'Arjun Reddy',   'arjun.reddy@facilityops.example',   '+91-98450-10008', 'OPS', 'Operations Lead'         FROM dual UNION ALL
    SELECT 'EMP-009', 'Divya Pillai',  'divya.pillai@facilityops.example',  '+91-98450-10009', 'OPS', 'Warehouse Supervisor'    FROM dual UNION ALL
    SELECT 'EMP-010', 'Suresh Kumar',  'suresh.kumar@facilityops.example',  '+91-98450-10010', 'FAC', 'HVAC Technician'         FROM dual
) v
JOIN departments d ON d.dept_code = v.dcode;

-- ---------------------------------------------------------------------- USERS
-- password_hash is a placeholder. In Phase 3 the backend will generate real
-- BCrypt hashes. Never store plain-text passwords.
INSERT INTO users (username, password_hash, full_name, email, role, employee_id)
SELECT v.uname, 'REPLACE_WITH_BCRYPT_HASH', e.full_name, e.email, v.urole, e.employee_id
FROM (
    SELECT 'admin'      uname, 'ADMIN'      urole, 'EMP-001' ecode FROM dual UNION ALL
    SELECT 'rahul.v',          'TECHNICIAN',        'EMP-002'       FROM dual UNION ALL
    SELECT 'meera.n',          'VIEWER',            'EMP-007'       FROM dual
) v
JOIN employees e ON e.employee_code = v.ecode;

-- ------------------------------------------------------------------ BUILDINGS
INSERT INTO buildings (building_code, name, address, description) VALUES
    ('HQ', 'Headquarters Tower', '120 Business Park Road, Bengaluru, Karnataka 560001',
     'Four-storey head office with reception, server room and meeting rooms');
INSERT INTO buildings (building_code, name, address, description) VALUES
    ('ENG', 'Engineering Annex', '122 Business Park Road, Bengaluru, Karnataka 560001',
     'Engineering labs and project offices');
INSERT INTO buildings (building_code, name, address, description) VALUES
    ('WH', 'Central Warehouse', '45 Industrial Layout, Peenya, Bengaluru, Karnataka 560058',
     'Storage and dispatch facility with a mezzanine office');

-- --------------------------------------------------------------------- FLOORS
INSERT INTO floors (building_id, floor_number, description)
SELECT b.building_id, v.fno, v.fdesc
FROM (
    SELECT 'HQ' bcode, 0 fno, 'Ground floor - lobby and server room' fdesc FROM dual UNION ALL
    SELECT 'HQ', 1, 'First floor - HR and Finance'            FROM dual UNION ALL
    SELECT 'HQ', 2, 'Second floor - Operations'               FROM dual UNION ALL
    SELECT 'HQ', 3, 'Third floor - Management and IT'         FROM dual UNION ALL
    SELECT 'ENG', 0, 'Ground floor - laboratories'            FROM dual UNION ALL
    SELECT 'ENG', 1, 'First floor - project offices'          FROM dual UNION ALL
    SELECT 'WH', 0, 'Warehouse floor'                         FROM dual UNION ALL
    SELECT 'WH', 1, 'Mezzanine office'                        FROM dual
) v
JOIN buildings b ON b.building_code = v.bcode;

-- ---------------------------------------------------------------------- ROOMS
INSERT INTO rooms (floor_id, room_number, room_type, capacity, status)
SELECT f.floor_id, v.rno, v.rtype, v.cap, v.rstatus
FROM (
    SELECT 'HQ' bcode, 0 fno, 'G-01' rno, 'OTHER'   rtype, 20 cap, 'AVAILABLE'   rstatus FROM dual UNION ALL
    SELECT 'HQ', 0, 'G-02', 'SERVER',  2, 'AVAILABLE'   FROM dual UNION ALL
    SELECT 'HQ', 1, '101',  'OFFICE', 12, 'OCCUPIED'    FROM dual UNION ALL
    SELECT 'HQ', 1, '102',  'OFFICE',  8, 'OCCUPIED'    FROM dual UNION ALL
    SELECT 'HQ', 1, '103',  'MEETING',10, 'AVAILABLE'   FROM dual UNION ALL
    SELECT 'HQ', 2, '201',  'OFFICE', 15, 'OCCUPIED'    FROM dual UNION ALL
    SELECT 'HQ', 2, '202',  'MEETING',20, 'AVAILABLE'   FROM dual UNION ALL
    SELECT 'HQ', 2, '203',  'STORAGE', 0, 'AVAILABLE'   FROM dual UNION ALL
    SELECT 'HQ', 3, '301',  'OFFICE', 25, 'OCCUPIED'    FROM dual UNION ALL
    SELECT 'HQ', 3, '302',  'MEETING', 6, 'MAINTENANCE' FROM dual UNION ALL
    SELECT 'ENG', 0, 'E-001','LAB',   18, 'OCCUPIED'    FROM dual UNION ALL
    SELECT 'ENG', 0, 'E-002','LAB',   12, 'AVAILABLE'   FROM dual UNION ALL
    SELECT 'ENG', 1, 'E-101','OFFICE',10, 'OCCUPIED'    FROM dual UNION ALL
    SELECT 'ENG', 1, 'E-102','MEETING',8, 'AVAILABLE'   FROM dual UNION ALL
    SELECT 'WH', 0, 'W-001','STORAGE', 4, 'OCCUPIED'    FROM dual UNION ALL
    SELECT 'WH', 0, 'W-002','STORAGE', 4, 'AVAILABLE'   FROM dual UNION ALL
    SELECT 'WH', 1, 'W-101','OFFICE',  3, 'OCCUPIED'    FROM dual
) v
JOIN buildings b ON b.building_code = v.bcode
JOIN floors    f ON f.building_id = b.building_id AND f.floor_number = v.fno;

-- --------------------------------------------------------------------- ASSETS
-- The room is looked up with a correlated scalar subquery. It returns NULL
-- when v.rno is NULL (building-level assets such as the forklift).
INSERT INTO assets (asset_code, name, category, purchase_date, cost, status, building_id, room_id)
SELECT v.acode, v.aname, v.cat, v.pdate, v.cost, v.astatus, b.building_id,
       (SELECT r.room_id
          FROM rooms r JOIN floors f ON f.floor_id = r.floor_id
         WHERE f.building_id = b.building_id AND r.room_number = v.rno)
FROM (
    SELECT 'AST-0001' acode, 'Dell Latitude 5540 Laptop' aname, 'IT_EQUIPMENT' cat, DATE '2025-02-10' pdate,   78500 cost, 'ASSIGNED'          astatus, 'HQ' bcode, '301'   rno FROM dual UNION ALL
    SELECT 'AST-0002', 'Dell Latitude 5540 Laptop',      'IT_EQUIPMENT', DATE '2025-02-10',   78500, 'ASSIGNED',          'HQ',  '301'   FROM dual UNION ALL
    SELECT 'AST-0003', 'HP LaserJet Pro M404 Printer',   'IT_EQUIPMENT', DATE '2024-06-18',   24900, 'AVAILABLE',         'HQ',  '201'   FROM dual UNION ALL
    SELECT 'AST-0004', 'Dell PowerEdge R650 Server',     'IT_EQUIPMENT', DATE '2024-01-22',  485000, 'AVAILABLE',         'HQ',  'G-02'  FROM dual UNION ALL
    SELECT 'AST-0005', 'Daikin VRV Air Conditioner',     'HVAC',         DATE '2023-04-05',  265000, 'AVAILABLE',         'HQ',  '302'   FROM dual UNION ALL
    SELECT 'AST-0006', 'Executive Office Desk',          'FURNITURE',    DATE '2022-08-12',   32000, 'AVAILABLE',         'HQ',  '301'   FROM dual UNION ALL
    SELECT 'AST-0007', 'Ergonomic Office Chair',         'FURNITURE',    DATE '2023-09-01',   14500, 'AVAILABLE',         'HQ',  '201'   FROM dual UNION ALL
    SELECT 'AST-0008', 'Carrier Split Air Conditioner',  'HVAC',         DATE '2021-05-20',   54000, 'AVAILABLE',         'ENG', 'E-001' FROM dual UNION ALL
    SELECT 'AST-0009', 'Tektronix TBS1052C Oscilloscope','ELECTRICAL',   DATE '2024-03-14',   62000, 'AVAILABLE',         'ENG', 'E-001' FROM dual UNION ALL
    SELECT 'AST-0010', 'CO2 Fire Extinguisher 4.5 kg',   'SAFETY',       DATE '2024-11-02',    6800, 'AVAILABLE',         'ENG', 'E-102' FROM dual UNION ALL
    SELECT 'AST-0011', 'Heavy-Duty Pallet Rack',         'FURNITURE',    DATE '2022-02-15',   45000, 'AVAILABLE',         'WH',  'W-001' FROM dual UNION ALL
    SELECT 'AST-0012', 'Toyota Electric Forklift 2.5 t', 'VEHICLE',      DATE '2023-07-19', 1250000, 'UNDER_MAINTENANCE', 'WH',  NULL    FROM dual UNION ALL
    SELECT 'AST-0013', 'Lenovo ThinkPad T14 Laptop',     'IT_EQUIPMENT', DATE '2025-06-30',   82000, 'ASSIGNED',          'WH',  'W-101' FROM dual UNION ALL
    SELECT 'AST-0014', 'Dell OptiPlex 7080 Desktop',     'IT_EQUIPMENT', DATE '2018-03-12',   42000, 'RETIRED',           'HQ',  NULL    FROM dual UNION ALL
    SELECT 'AST-0015', 'APC Smart-UPS 3000VA',           'ELECTRICAL',   DATE '2023-10-10',   98000, 'AVAILABLE',         'HQ',  'G-02'  FROM dual
) v
JOIN buildings b ON b.building_code = v.bcode;

-- ---------------------------------------------------------- ASSET_ASSIGNMENTS
-- return_date NULL = still assigned. AST-0001 shows history: a short loan to
-- EMP-005, returned, then assigned to EMP-006.
INSERT INTO asset_assignments (asset_id, employee_id, assigned_date, return_date, notes)
SELECT a.asset_id, e.employee_id, v.adate, v.rdate, v.notes
FROM (
    SELECT 'AST-0014' acode, 'EMP-004' ecode, DATE '2018-04-01' adate, DATE '2025-01-31' rdate, 'Retired after hardware refresh' notes FROM dual UNION ALL
    SELECT 'AST-0003', 'EMP-008', DATE '2024-07-01', DATE '2025-12-01', 'Moved to shared floor printing'   FROM dual UNION ALL
    SELECT 'AST-0001', 'EMP-005', DATE '2025-02-15', DATE '2025-02-28', 'Temporary use during setup'      FROM dual UNION ALL
    SELECT 'AST-0001', 'EMP-006', DATE '2025-03-01', NULL,              'Issued on joining'               FROM dual UNION ALL
    SELECT 'AST-0002', 'EMP-007', DATE '2025-03-01', NULL,              'Issued for finance reporting'    FROM dual UNION ALL
    SELECT 'AST-0013', 'EMP-009', DATE '2025-07-15', NULL,              'Warehouse inventory tracking'    FROM dual
) v
JOIN assets    a ON a.asset_code    = v.acode
JOIN employees e ON e.employee_code = v.ecode;

-- ------------------------------------------------------ MAINTENANCE_REQUESTS
INSERT INTO maintenance_requests
    (request_no, title, description, building_id, room_id, asset_id, requested_by,
     priority, status, resolved_at, created_at)
SELECT v.rno, v.title, v.descr, b.building_id,
       (SELECT r.room_id FROM rooms r JOIN floors f ON f.floor_id = r.floor_id
         WHERE f.building_id = b.building_id AND r.room_number = v.room),
       (SELECT a.asset_id FROM assets a WHERE a.asset_code = v.acode),
       (SELECT e.employee_id FROM employees e WHERE e.employee_code = v.ecode),
       v.prio, v.rstatus, v.resolved, v.created
FROM (
    SELECT 'MR-2026-0001' rno, 'Air conditioner not cooling' title,
           'Meeting room 302 stays above 30 C even with the unit running.' descr,
           'HQ' bcode, '302' room, 'AST-0005' acode, 'EMP-006' ecode, 'HIGH' prio, 'OPEN' rstatus,
           CAST(NULL AS TIMESTAMP) resolved, TIMESTAMP '2026-12-18 09:15:00' created FROM dual UNION ALL
    SELECT 'MR-2026-0002', 'Forklift hydraulic leak',
           'Hydraulic oil leaking from the lift cylinder. Forklift taken out of service.',
           'WH', NULL, 'AST-0012', 'EMP-009', 'CRITICAL', 'IN_PROGRESS',
           CAST(NULL AS TIMESTAMP), TIMESTAMP '2026-12-15 08:40:00' FROM dual UNION ALL
    SELECT 'MR-2026-0003', 'Printer paper jam',
           'Recurring paper jam on the second floor printer.',
           'HQ', '201', 'AST-0003', 'EMP-007', 'LOW', 'CLOSED',
           TIMESTAMP '2026-10-12 16:30:00', TIMESTAMP '2026-10-08 11:05:00' FROM dual UNION ALL
    SELECT 'MR-2026-0004', 'Flickering lights in lab',
           'Ceiling lights in lab E-001 flicker during the afternoon.',
           'ENG', 'E-001', NULL, 'EMP-005', 'MEDIUM', 'IN_PROGRESS',
           CAST(NULL AS TIMESTAMP), TIMESTAMP '2026-12-19 14:20:00' FROM dual UNION ALL
    SELECT 'MR-2026-0005', 'UPS battery warning',
           'UPS shows a replace-battery alarm. Server room is at risk during power cuts.',
           'HQ', 'G-02', 'AST-0015', 'EMP-004', 'HIGH', 'OPEN',
           CAST(NULL AS TIMESTAMP), TIMESTAMP '2026-12-21 10:00:00' FROM dual UNION ALL
    SELECT 'MR-2026-0006', 'Broken chair armrest',
           'Armrest on an ergonomic chair in room 201 has snapped.',
           'HQ', '201', 'AST-0007', 'EMP-007', 'LOW', 'RESOLVED',
           TIMESTAMP '2026-11-20 15:45:00', TIMESTAMP '2026-11-17 09:30:00' FROM dual UNION ALL
    SELECT 'MR-2026-0007', 'Water leakage near entrance',
           'Water seeping through the lobby ceiling after rain.',
           'HQ', 'G-01', NULL, 'EMP-008', 'CRITICAL', 'OPEN',
           CAST(NULL AS TIMESTAMP), TIMESTAMP '2026-12-22 07:50:00' FROM dual UNION ALL
    SELECT 'MR-2026-0008', 'Fire extinguisher inspection due',
           'Annual inspection tag expires at the end of the month.',
           'ENG', 'E-102', 'AST-0010', 'EMP-003', 'MEDIUM', 'OPEN',
           CAST(NULL AS TIMESTAMP), TIMESTAMP '2026-12-22 13:10:00' FROM dual
) v
JOIN buildings b ON b.building_code = v.bcode;

-- ---------------------------------------------------------------- WORK_ORDERS
INSERT INTO work_orders
    (wo_number, request_id, assigned_to, work_description, status,
     scheduled_date, completion_date, cost, created_at)
SELECT v.wno, mr.request_id, e.employee_id, v.descr, v.wstatus,
       v.sched, v.completed, v.cost, v.created
FROM (
    SELECT 'WO-2026-0001' wno, 'MR-2026-0002' rno, 'EMP-002' ecode,
           'Drain hydraulic system, replace lift cylinder seals and refill oil.' descr,
           'IN_PROGRESS' wstatus, DATE '2026-12-20' sched, CAST(NULL AS DATE) completed,
           CAST(NULL AS NUMBER) cost, TIMESTAMP '2026-12-16 09:00:00' created FROM dual UNION ALL
    SELECT 'WO-2026-0002', 'MR-2026-0003', 'EMP-002',
           'Clean paper path rollers and replace worn pickup roller.',
           'COMPLETED', DATE '2026-10-10', DATE '2026-10-12', 3500, TIMESTAMP '2026-10-09 10:00:00' FROM dual UNION ALL
    SELECT 'WO-2026-0003', 'MR-2026-0004', 'EMP-003',
           'Inspect ballast and wiring in lab E-001, replace faulty fittings.',
           'PENDING', DATE '2026-12-28', CAST(NULL AS DATE), CAST(NULL AS NUMBER),
           TIMESTAMP '2026-12-20 08:30:00' FROM dual UNION ALL
    SELECT 'WO-2026-0004', 'MR-2026-0006', 'EMP-002',
           'Replace chair armrest assembly.',
           'COMPLETED', DATE '2026-11-19', DATE '2026-11-20', 1200, TIMESTAMP '2026-11-18 09:00:00' FROM dual
) v
JOIN maintenance_requests mr ON mr.request_no    = v.rno
JOIN employees            e  ON e.employee_code  = v.ecode;

-- --------------------------------------------------------------- ACTIVITY_LOG
INSERT INTO activity_log (entity_type, entity_id, action, description, performed_by, created_at) VALUES
    ('MAINTENANCE_REQUEST', 7, 'CREATED',  'Request MR-2026-0007 created: Water leakage near entrance', 'meera.n', TIMESTAMP '2026-12-22 07:50:00');
INSERT INTO activity_log (entity_type, entity_id, action, description, performed_by, created_at) VALUES
    ('MAINTENANCE_REQUEST', 8, 'CREATED',  'Request MR-2026-0008 created: Fire extinguisher inspection due', 'admin', TIMESTAMP '2026-12-22 13:10:00');
INSERT INTO activity_log (entity_type, entity_id, action, description, performed_by, created_at) VALUES
    ('MAINTENANCE_REQUEST', 5, 'CREATED',  'Request MR-2026-0005 created: UPS battery warning', 'admin', TIMESTAMP '2026-12-21 10:00:00');
INSERT INTO activity_log (entity_type, entity_id, action, description, performed_by, created_at) VALUES
    ('WORK_ORDER', 3, 'CREATED',  'Work order WO-2026-0003 created for MR-2026-0004', 'admin', TIMESTAMP '2026-12-20 08:30:00');
INSERT INTO activity_log (entity_type, entity_id, action, description, performed_by, created_at) VALUES
    ('WORK_ORDER', 1, 'CREATED',  'Work order WO-2026-0001 created for MR-2026-0002', 'admin', TIMESTAMP '2026-12-16 09:00:00');
INSERT INTO activity_log (entity_type, entity_id, action, description, performed_by, created_at) VALUES
    ('ASSET', 13, 'ASSIGNED', 'Asset AST-0013 assigned to EMP-009', 'admin', TIMESTAMP '2025-07-15 10:00:00');

COMMIT;

-- =============================================================================
-- VERIFY: expected counts
--   departments 5, employees 10, users 3, buildings 3, floors 8, rooms 17,
--   assets 15, asset_assignments 6, maintenance_requests 8, work_orders 4,
--   activity_log 6
-- =============================================================================
SELECT 'DEPARTMENTS' t, COUNT(*) c FROM departments UNION ALL
SELECT 'EMPLOYEES', COUNT(*) FROM employees UNION ALL
SELECT 'USERS', COUNT(*) FROM users UNION ALL
SELECT 'BUILDINGS', COUNT(*) FROM buildings UNION ALL
SELECT 'FLOORS', COUNT(*) FROM floors UNION ALL
SELECT 'ROOMS', COUNT(*) FROM rooms UNION ALL
SELECT 'ASSETS', COUNT(*) FROM assets UNION ALL
SELECT 'ASSET_ASSIGNMENTS', COUNT(*) FROM asset_assignments UNION ALL
SELECT 'MAINTENANCE_REQUESTS', COUNT(*) FROM maintenance_requests UNION ALL
SELECT 'WORK_ORDERS', COUNT(*) FROM work_orders UNION ALL
SELECT 'ACTIVITY_LOG', COUNT(*) FROM activity_log;
