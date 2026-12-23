# Phase 7: Employees and Asset Assignment

## Schema check

`EMPLOYEES` and `ASSET_ASSIGNMENTS` from Phase 2 are used as they are. **No database change.**

| Requested | Database | Decision |
|---|---|---|
| Employee ID | `employee_id` | shown in the detail view |
| Employee code | `employee_code` | as is |
| **First name, last name** | **only `full_name` exists** | one **Full name** field. No columns were invented. Splitting it would need a schema change (new columns, a data migration for the sample rows, changes to the `USERS` link); say so if you want that |
| Email, phone, designation | `email`, `phone`, `designation` | as is |
| Department | `department_id` | department dropdown |
| Status | `status` ACTIVE / INACTIVE | as is |
| Assignment status | not a column | derived: `return_date IS NULL` = ACTIVE, otherwise RETURNED |

## Employees

| Method | Path | Notes |
|---|---|---|
| GET | `/api/employees` | filters `departmentId`, `status`, `q`; paging and sorting as in the other modules |
| GET | `/api/employees/{id}` | |
| POST / PUT / DELETE | `/api/employees[/{id}]` | ADMIN or MANAGER |

Rules:

| Rule | HTTP |
|---|---|
| Employee code unique (stored upper case) | 409 |
| Email unique (stored lower case, so the unique constraint is effectively case-insensitive) | 409 |
| Department must exist | 404 |
| Email format, lengths, required fields | 400 |
| Delete blocked by assignment history, maintenance requests (as requester), work orders (as technician) or a linked user account | 409 |
| Cannot be set INACTIVE while holding assets (active assignments) | 409 |

Because history blocks deletion, the UI tells the user to mark an employee Inactive instead.
The second rule is an addition: an inactive employee cannot receive assets, so one who still holds assets would be an inconsistent state.

## Asset assignment

| Method | Path | Notes |
|---|---|---|
| GET | `/api/assignments` | filters `employeeId`, `assetId`, `status` (ACTIVE / RETURNED), `q` |
| GET | `/api/assignments/{id}` | |
| POST | `/api/assignments` | assigns an asset. ADMIN or MANAGER |
| POST | `/api/assignments/{id}/return` | returns it. ADMIN or MANAGER. Body optional |

There is deliberately no PUT or DELETE, so the history cannot be changed from the API.

```
POST /api/assignments   { "assetId": 3, "employeeId": 5, "assignedDate": "2026-12-23", "notes": "..." }
  AssignmentController      validates, reads the user name from the JWT
  AssignmentService.assign  @Transactional
    AssignmentProcedureRepository.assignAsset  -> SimpleJdbcCall -> ASSIGN_ASSET
        locks the asset row, requires AVAILABLE and an ACTIVE employee,
        inserts the assignment, sets the asset to ASSIGNED, writes activity_log
    AssetAssignmentRepository.findById         reads the new row back
  Spring commits

POST /api/assignments/{id}/return   { "returnDate": "2026-12-23" }     (body optional)
  AssignmentService.returnAsset  @Transactional
    findActiveAssetId(id)        a plain id query: 404 if missing, 409 if already returned
    AssignmentProcedureRepository.returnAsset  -> RETURN_ASSET
        sets return_date, sets the asset back to AVAILABLE, writes activity_log
    findById                     reads the closed assignment back
  Spring commits
```

Notes:

- The procedures never commit; Spring's transaction does. If the read-back fails, the procedure's changes roll back with it.
- The return flow looks up only the asset id (no entity is loaded) before calling `RETURN_ASSET`. That avoids a stale cached asset, because the procedure changes the rows directly in the database.
- Errors from the procedures go through `OracleProcedureErrors` (Phase 5):

| Oracle code | Meaning | HTTP |
|---|---|---|
| 20010 | asset not found | 404 |
| 20011 | asset not AVAILABLE, or already has an active assignment | 409 |
| 20012 | employee not found or not active | 400 |
| 20014 | no active assignment for the asset | 409 |
| 20015 | return date before the assigned date | 400 |

- Dates in the request cannot be in the future (400). If omitted, the procedure uses today.
- The unique index `uq_asg_one_active_per_asset` still guarantees one active assignment per asset, even if two users act at once.

## Frontend

| Route | Page | Purpose |
|---|---|---|
| `/employees` | Employees | CRUD, filters by department and status, search, sort, pagination |
| `/assignments` | Asset Assignment | assets currently assigned (`status=ACTIVE`). "Assign asset" opens a dialog listing only AVAILABLE assets and ACTIVE employees. "Return" asks for a return date |
| `/assignment-history` | Assignment History | all assignments, read-only, filters by employee, asset and status |

All pages use the existing sidebar, tables, modals, pagination and toasts. Add, assign and return buttons show only for ADMIN and MANAGER; the backend enforces it anyway.
The sidebar has three new entries: Employees (Organization), Asset Assignment and Assignment History (Assets).

Files:

- Backend: `Employee`, `EmployeeStatus`, `AssetAssignment`, `AssignmentStatus`; `EmployeeRepository`, `EmployeeSpecifications`, `AssetAssignmentRepository`, `AssignmentSpecifications`, `AssignmentProcedureRepository`; `dto/employee/*`, `dto/assignment/*`; `EmployeeService`, `AssignmentService`; `EmployeeController`, `AssignmentController`.
- Frontend: `types/employee.ts`, `types/assignment.ts`; `api/employees.ts`, `api/assignments.ts`; `pages/EmployeesPage.tsx`, `pages/AssetAssignmentsPage.tsx`, `pages/AssignmentHistoryPage.tsx`; additions to `hooks/useLookups.ts`, `utils/options.ts`, `routes/navigation.ts`, `routes/AppRoutes.tsx`.
- Existing modules were not changed beyond those additive entries.

## Not yet verified (nothing has been executed)

Needs compilation, a real Oracle database and a running backend:

1. Backend compiles; frontend `npm run build` type-checks.
2. `SimpleJdbcCall` for `ASSIGN_ASSET` and `RETURN_ASSET`: parameter order and types, OUT `P_ASSIGNMENT_ID`, joining the JPA transaction, null date handling.
3. Extraction of the `ORA-200xx` message text and the HTTP mapping for the assignment errors.
4. Specification queries: employee search across five columns, assignment filters, `status` mapped to `return_date IS NULL`, sorting by `asset.assetCode` and `employee.fullName`.
5. Native counts against `asset_assignments`, `maintenance_requests`, `work_orders` and `users`.
6. Visual check of the three pages and the two dialogs.

Checks to run once it starts (sample data: 10 employees, 6 assignments of which 3 active):

1. Employees: create, duplicate code (409), duplicate email (409), edit department, search, filters.
2. Delete `EMP-006` (has assignment history): 409 toast. Create a new employee and delete it: 204.
3. Set `EMP-006` (holds `AST-0001`) to Inactive: 409. Return the asset first, then it succeeds.
4. Assign page: `AST-0003` (available) to an active employee: the asset becomes ASSIGNED on the Assets page; it disappears from the "available" dropdown.
5. Assign an asset that is already assigned (call the API directly with `AST-0001`): 409. Assign to an inactive employee: 400.
6. Return `AST-0003` with today's date: it moves to History as Returned and is AVAILABLE again.
7. Return again (API): 409. Return date before the assigned date: 400.
8. As `meera.n` (VIEWER): no Add, Assign or Return buttons; direct write calls return 403.
