# Phase 2: Oracle schema, sample data and PL/SQL

## 1. Entity relationships

```
DEPARTMENTS 1──* EMPLOYEES 1──0..1 USERS
BUILDINGS 1──* FLOORS 1──* ROOMS
BUILDINGS 1──* ASSETS *──0..1 ROOMS
ASSETS 1──* ASSET_ASSIGNMENTS *──1 EMPLOYEES
BUILDINGS 1──* MAINTENANCE_REQUESTS *──0..1 ROOMS / 0..1 ASSETS / 1 EMPLOYEES (requested_by)
MAINTENANCE_REQUESTS 1──0..1 WORK_ORDERS *──1 EMPLOYEES (assigned_to, the technician)
ACTIVITY_LOG (stand-alone audit trail)
```

Every foreign key uses the default `ON DELETE` behaviour (restrict). Deleting a building that still has floors fails with `ORA-02292`. The Java service will translate that into a clear "cannot delete, it is in use" message (HTTP 409).

## 2. Tables

| Table | Purpose | Key constraints |
|---|---|---|
| DEPARTMENTS | Organisational units | PK `department_id`; unique `dept_code` and `name` |
| EMPLOYEES | People who request, hold assets or do the work | unique `employee_code`, `email`; FK to department; status ACTIVE/INACTIVE |
| USERS | Application logins | unique `username`, `email`; role ADMIN/MANAGER/TECHNICIAN/VIEWER; optional FK to employee; `is_active` 0/1 |
| BUILDINGS | Top of the location hierarchy | unique `building_code` |
| FLOORS | Floors of a building | unique `(building_id, floor_number)` |
| ROOMS | Rooms on a floor | unique `(floor_id, room_number)`; type and status lists; `capacity >= 0` |
| ASSETS | Physical items (`description` column added in Phase 5) | unique `asset_code`; category and status lists; `cost >= 0`; FK building (required), FK room (optional) |
| ASSET_ASSIGNMENTS | One row per assignment, so history is kept | `return_date >= assigned_date`; `return_date IS NULL` means active |
| MAINTENANCE_REQUESTS | Problems reported by employees | unique `request_no`; priority and status lists |
| WORK_ORDERS | Work done for a request | unique `wo_number`; unique `request_id` (one work order per request); a COMPLETED order must have `completion_date` and `cost` |
| ACTIVITY_LOG | Feeds "Recent activities" on the dashboard | Added beyond your suggested list. It has no `updated_at` because rows are never changed |

### Design decisions

- **Identity columns** (`GENERATED ALWAYS AS IDENTITY`) generate primary keys. Oracle creates a hidden sequence for each. `ALWAYS` means nobody can supply an id by mistake. Spring/JPA uses `GenerationType.IDENTITY`.
- **Sequences** `seq_request_no` and `seq_work_order_no` build readable numbers such as `MR-2026-1000`. They start at 1000 so they never collide with the sample numbers.
- **Status values are stored as upper-case codes** (`IN_PROGRESS`). The React UI will show labels such as "In Progress". Check constraints keep the values valid even if someone bypasses the API.
- **`TIMESTAMP` vs `DATE`:** audit columns use `TIMESTAMP`. Business dates (purchase, assignment, completion) use `DATE`. Oracle's `DATE` also holds a time part, so the code uses `TRUNC()` for date-only values.
- **No boolean type:** Oracle SQL has none before 23ai, so `is_active` is `NUMBER(1)` with a 0/1 check.
- **`updated_at` triggers** are generated in a PL/SQL loop with `EXECUTE IMMEDIATE`, so the logic is written once for 10 tables.
- **Room-in-building rule:** an asset has `building_id` and an optional `room_id`. A foreign key cannot check that the room belongs to that building, so `ADD_ASSET` checks it. The Java service must do the same for updates.

## 3. Indexes

Oracle automatically indexes primary keys and unique constraints, but **not** foreign keys. Without an FK index, joins on that column are slow and deleting a parent row locks the child table more heavily.

| Index | Supports |
|---|---|
| `ix_employees_dept`, `ix_users_employee` | Employee lists by department, user to employee lookup |
| `ix_assets_building`, `ix_assets_room` | Assets by location, building/room summary report |
| `ix_assets_category`, `ix_assets_status` | Asset list filters |
| `ix_asg_asset`, `ix_asg_employee` | Assignment history per asset or employee |
| `ix_mr_building`, `ix_mr_room`, `ix_mr_asset`, `ix_mr_requested_by` | Request joins and reports |
| `ix_mr_status_priority` | Dashboard "active requests" and list filters |
| `ix_wo_technician`, `ix_wo_status` | Work order list and "pending work orders" count |
| `ix_activity_created` | Recent activities (newest first) |
| `uq_asg_one_active_per_asset` | **Business rule as an index.** A unique function-based index on `CASE WHEN return_date IS NULL THEN asset_id END`. Oracle does not index NULLs, so only active rows count and each asset can have at most one |

`floors.building_id` and `rooms.floor_id` need no extra index. Their unique constraints already lead with that column.

## 4. Sample data

Run order matters. Parent ids come from joins on business keys (`building_code`, `employee_code`, `asset_code`, `request_no`), because identity ids cannot be inserted.

Totals: 5 departments, 10 employees, 3 users, 3 buildings, 8 floors, 17 rooms, 15 assets, 6 assignments (including returned ones), 8 maintenance requests, 4 work orders, 6 activity entries.

Dashboard numbers after loading: 3 buildings, 17 rooms, 15 assets, 6 active requests (OPEN or IN_PROGRESS), 1 pending work order (WO-2026-0003).

`users.password_hash` holds the placeholder `REPLACE_WITH_BCRYPT_HASH`. Real BCrypt hashes are generated in Phase 3.

The activity log sample rows use fixed entity ids, which match a fresh run on an empty schema.

## 5. PL/SQL procedures

### Transaction model (important for interviews)

- Procedures **do not COMMIT**. The caller owns the transaction. In Spring, `@Transactional` commits when the service method returns and rolls back if it throws. This allows several procedure calls and Java operations to succeed or fail together.
- Each procedure starts with a `SAVEPOINT`. On any error it runs `ROLLBACK TO SAVEPOINT`, clears its OUT parameters, and re-raises. Partial work inside the procedure is never left behind.
- Rows that will be changed are locked with `SELECT ... FOR UPDATE`. Two users cannot assign the same asset or convert the same request at the same time. The second caller waits, then sees the new status and gets a clean business error.

### Error handling

`RAISE_APPLICATION_ERROR(-20xxx, message)` raises a custom error. The code list is at the top of `04_procedures.sql`. Named Oracle exceptions are mapped too: `DUP_VAL_ON_INDEX` (unique violated) and `ORA-02290` (check violated, via `PRAGMA EXCEPTION_INIT`). `WHEN OTHERS THEN ROLLBACK TO SAVEPOINT ...; RAISE;` rolls back and passes the original error on unchanged.

### What each procedure does

| Procedure | Steps |
|---|---|
| `ADD_ASSET` | Validates input, building and room-in-building. Inserts with status AVAILABLE. Returns the new id with `RETURNING ... INTO`. Logs the activity. |
| `ASSIGN_ASSET` | Locks the asset, requires AVAILABLE, requires an ACTIVE employee. Inserts the assignment, sets the asset to ASSIGNED, logs. |
| `RETURN_ASSET` (extra) | Finds the active assignment, sets `return_date`, sets the asset back to AVAILABLE, logs. |
| `CREATE_WORK_ORDER` | Locks the request, requires OPEN and no existing work order, requires an ACTIVE technician. Generates `WO-yyyy-nnnn`, inserts the work order as PENDING, sets the request to IN_PROGRESS, sets an AVAILABLE asset to UNDER_MAINTENANCE, logs. |
| `COMPLETE_WORK_ORDER` (extra) | Requires PENDING or IN_PROGRESS. Sets COMPLETED with date and cost, sets the request to RESOLVED, releases the asset, logs. |
| `LOG_ACTIVITY` | Helper that inserts into `activity_log`. |

The two "extra" procedures are not in your list. Without them, returning an asset and finishing a work order would need several separate updates in Java that could drift out of sync. They can be dropped if you prefer to keep three.

### Why PL/SQL here and not plain Java JPA calls

Each operation touches 3 to 4 tables and has rules that must hold together. Running them inside the database takes one round trip, keeps the rules next to the data, and makes them reusable from any client. CRUD (buildings, rooms, departments, employees) stays in plain JPA, which is simpler.

### How Java will call them (Phase 5 and 8 preview)

```java
SimpleJdbcCall call = new SimpleJdbcCall(jdbcTemplate)
        .withProcedureName("ASSIGN_ASSET")
        .withoutProcedureColumnMetaDataAccess()          // avoid metadata lookups
        .declareParameters(
            new SqlParameter("P_ASSET_ID", Types.NUMERIC),
            new SqlParameter("P_EMPLOYEE_ID", Types.NUMERIC),
            new SqlParameter("P_ASSIGNED_DATE", Types.DATE),
            new SqlParameter("P_NOTES", Types.VARCHAR),
            new SqlParameter("P_PERFORMED_BY", Types.VARCHAR),
            new SqlOutParameter("P_ASSIGNMENT_ID", Types.NUMERIC));

Map<String, Object> out = call.execute(new MapSqlParameterSource()
        .addValue("P_ASSET_ID", assetId)
        .addValue("P_EMPLOYEE_ID", employeeId)
        .addValue("P_ASSIGNED_DATE", null)
        .addValue("P_NOTES", notes)
        .addValue("P_PERFORMED_BY", username));
Long assignmentId = ((Number) out.get("P_ASSIGNMENT_ID")).longValue();
```

Error handling: Spring wraps the `SQLException` in a `DataAccessException`. The service reads `sqlException.getErrorCode()`. For `ORA-20011` it returns `20011`. The `@RestControllerAdvice` maps 20010/20020/20030 to HTTP 404, 20011/20021/20022/20031 to 409, and 20001/20003/20012/20023/20024/20032 to 400. The service method should be `@Transactional`.

## 6. Running the scripts (when you later have an Oracle database)

Not needed now. Order: `01` as admin in the pluggable database, then `02`, `03`, `04` as FACILITYOPS. Each script ends with a verification query. After `04`, the `user_errors` query must return no rows.

Review caveat: none of this has been executed. Oracle will report any typo on the first run, and we will fix it then.

## 7. Interview questions

1. What is the difference between a primary key, unique constraint and unique index in Oracle?
2. Why does Oracle not index foreign keys automatically, and what happens if you do not index them?
3. How does `GENERATED ALWAYS AS IDENTITY` differ from `BY DEFAULT`, and from a sequence plus trigger?
4. Explain the function-based unique index that allows only one active assignment per asset. Why do NULLs make it work?
5. Why do the procedures not COMMIT? Who should control the transaction?
6. What does `SELECT ... FOR UPDATE` do and what problem does it prevent here?
7. What is a SAVEPOINT? Compare `ROLLBACK` and `ROLLBACK TO SAVEPOINT`.
8. How does `RAISE_APPLICATION_ERROR` differ from a normal exception, and what number range can you use?
9. What does `%TYPE` do and why is it better than hard-coding `NUMBER` or `VARCHAR2(20)`?
10. When would you choose a stored procedure over doing the same work in Java, and when not?
11. What is the difference between `DATE` and `TIMESTAMP` in Oracle?
12. What is `PRAGMA EXCEPTION_INIT`?
13. Why use `DUP_VAL_ON_INDEX` instead of checking with `SELECT COUNT(*)` first (race conditions)?
14. What does `ON DELETE CASCADE` do, and why did we not use it?
