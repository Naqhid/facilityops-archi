# FacilityOps backend

Spring Boot 3.5, Java 17, Maven, Oracle (JDBC), JWT authentication.

## Environment variables

See `.env.example`. Required: `DB_URL`, `DB_USERNAME`, `DB_PASSWORD`, `JWT_SECRET` (32+ characters).
Optional: `JWT_EXPIRATION_MINUTES`, `SERVER_PORT`, `CORS_ALLOWED_ORIGINS`, `INITIAL_USER_PASSWORD`.

## Build and run (on a machine with JDK 17 and Maven)

```
mvn clean package
java -jar target/facilityops-backend-0.1.0.jar
```

## Package layout (`com.facilityops`)

| Package | Role |
|---|---|
| `controller` | HTTP endpoints, request validation, role checks |
| `service` | Business rules and transactions |
| `repository` | Spring Data JPA repositories (and PL/SQL calls in later phases) |
| `entity` | JPA classes mapped to Oracle tables |
| `dto` | Request / response objects (entities never leave the service layer) |
| `security` | JWT creation, JWT filter, user lookup |
| `config` | Security and startup configuration |
| `exception` | Domain exceptions and the global error handler |
| `common` | Shared response types |
| `export` | CSV, Excel (.xlsx) and PDF writers for the reports (no external library) |

## API

All endpoints except login and health need `Authorization: Bearer <token>`.
Reads: any authenticated user. POST / PUT / DELETE: ADMIN or MANAGER.
Lists accept `page` (0-based), `size` (max 100), `sort=property,asc|desc` and `q` (text search).
An unsupported `sort` property returns 400.

| Method | Path | Notes |
|---|---|---|
| POST | `/api/auth/login` | public. Body `{username, password}` |
| GET | `/api/auth/me` | current user |
| GET | `/actuator/health` | public |
| GET | `/api/departments` | `q`; sort: departmentId, deptCode, name, createdAt |
| GET / POST | `/api/departments`, `/api/departments/{id}` | |
| PUT / DELETE | `/api/departments/{id}` | |
| GET | `/api/buildings` | `q` (code, name, address); sort: buildingId, buildingCode, name, address, createdAt |
| GET / PUT / DELETE | `/api/buildings/{id}` | DELETE returns 409 while floors, assets or maintenance requests exist |
| POST | `/api/buildings` | |
| GET | `/api/floors` | `buildingId`, `q`; sort: floorId, floorNumber, description, createdAt, building.buildingCode, building.name |
| GET / PUT / DELETE | `/api/floors/{id}` | DELETE returns 409 while rooms exist |
| POST | `/api/floors` | body `{buildingId, floorNumber, description}`; 409 if the number exists in that building |
| GET | `/api/rooms` | `buildingId`, `floorId`, `roomType`, `status`, `q`; sort: roomId, roomNumber, roomType, capacity, status, createdAt, floor.floorNumber, floor.building.buildingCode, floor.building.name |
| GET / PUT / DELETE | `/api/rooms/{id}` | DELETE returns 409 while assets or maintenance requests reference the room |
| POST | `/api/rooms` | body `{floorId, roomNumber, roomType, capacity, status?}`; 409 if the number exists on that floor |
| GET | `/api/assets` | `buildingId`, `roomId`, `category`, `status`, `q` (code, name, description); sort: assetId, assetCode, name, category, status, purchaseDate, cost, createdAt, building.buildingCode, building.name, room.roomNumber |
| GET / PUT / DELETE | `/api/assets/{id}` | DELETE returns 409 while assignment history or maintenance requests exist |
| POST | `/api/assets` | calls the `ADD_ASSET` stored procedure. Body `{assetCode, name, category, description?, purchaseDate?, cost, buildingId, roomId?}`. New assets are AVAILABLE. 409 duplicate code, 400 room not in building, 404 unknown building |
| GET | `/api/employees` | `departmentId`, `status`, `q` (code, name, email, designation, department); sort: employeeId, employeeCode, fullName, email, designation, status, createdAt, department.deptCode, department.name |
| GET / PUT / DELETE | `/api/employees/{id}` | DELETE returns 409 while assignment history, maintenance requests, work orders or a user account exist. Setting INACTIVE returns 409 while the employee holds assets |
| POST | `/api/employees` | body `{employeeCode, fullName, email, phone?, departmentId, designation, status?}`; 409 on duplicate code or email |
| GET | `/api/assignments` | `employeeId`, `assetId`, `status` (ACTIVE or RETURNED), `q`; sort: assignmentId, assignedDate, returnDate, createdAt, asset.assetCode, asset.name, employee.employeeCode, employee.fullName |
| GET | `/api/assignments/{id}` | |
| POST | `/api/assignments` | calls `ASSIGN_ASSET`. Body `{assetId, employeeId, assignedDate?, notes?}`. 409 if the asset is not AVAILABLE, 400 if the employee is not active |
| POST | `/api/assignments/{id}/return` | calls `RETURN_ASSET`. Optional body `{returnDate?}`. 409 if already returned |
| GET | `/api/maintenance-requests` | `buildingId`, `roomId`, `assetId`, `priority`, `status`, `q` (number, title, description); sort: requestId, requestNo, title, priority, status, createdAt, resolvedAt, building.buildingCode, building.name, room.roomNumber, asset.assetCode, requestedBy.fullName |
| GET | `/api/maintenance-requests/{id}` | |
| POST | `/api/maintenance-requests` | body `{title, description?, buildingId, roomId?, assetId?, requestedById, priority?}`. Number `MR-yyyy-nnnn` from `SEQ_REQUEST_NO`; status OPEN; 400 if room or asset is not in the building, asset retired or requester inactive |
| PUT | `/api/maintenance-requests/{id}` | OPEN: all fields. IN_PROGRESS: title, description, priority only (409 if location, asset or requester change). RESOLVED / CLOSED: 409 |
| POST | `/api/maintenance-requests/{id}/close` | OPEN or RESOLVED only (409 otherwise) |
| GET | `/api/work-orders` | `requestId`, `status`, `technicianId`, `q`; sort: workOrderId, woNumber, status, scheduledDate, completionDate, cost, createdAt, request.requestNo, assignedTo.fullName |
| GET | `/api/work-orders/{id}` | |
| POST | `/api/work-orders` | calls `CREATE_WORK_ORDER`. Body `{requestId, assignedToId, workDescription, scheduledDate?}`. 409 if the request is not OPEN or already has a work order |
| PUT | `/api/work-orders/{id}` | body `{assignedToId, workDescription, scheduledDate?}`; PENDING or IN_PROGRESS only |
| POST | `/api/work-orders/{id}/start` | PENDING to IN_PROGRESS. ADMIN, MANAGER, or the assigned TECHNICIAN |
| POST | `/api/work-orders/{id}/complete` | calls `COMPLETE_WORK_ORDER`. Body `{cost}` (actual cost). ADMIN, MANAGER, or the assigned TECHNICIAN |

Maintenance requests and work orders have no DELETE: their history is preserved.

### Dashboard and reports (read-only, any signed-in user)

| Method | Path | Notes |
|---|---|---|
| GET | `/api/dashboard` | `months` (1 to 24, default 12). Totals, grouped counts for the charts, monthly activity, recent activity |
| GET | `/api/reports/asset-register` | `buildingId`, `category`, `assetStatus`, `from`, `to` (purchase date) |
| GET | `/api/reports/asset-assignments` | `buildingId`, `category`, `assignmentStatus`, `from`, `to` (assignment date) |
| GET | `/api/reports/maintenance-requests` | `buildingId`, `category`, `priority`, `requestStatus`, `from`, `to` (reported date) |
| GET | `/api/reports/work-orders` | `buildingId`, `category`, `priority`, `workOrderStatus`, `from`, `to` (creation date) |
| GET | `/api/reports/building-summary` | `buildingId` |
| GET | `/api/reports/{report}/export` | `format=csv\|xlsx\|pdf` plus the report's filters. Up to 5000 rows |

Reports take `page` and `size` and return `{content, page, size, totalElements, totalPages, summary}`; `summary` covers the whole filtered result. Dates are `yyyy-MM-dd` and inclusive. Details: `docs/phase9-dashboard-reports.md`.

There is no PUT or DELETE for assignments: history is preserved.
Employees have a single `fullName` (the table has one `full_name` column).

Asset updates: `PUT` takes the same fields plus optional `status`. Only AVAILABLE and RETIRED can be switched by hand (409 otherwise).
ASSIGNED is set by `ASSIGN_ASSET` and back to AVAILABLE by `RETURN_ASSET`; UNDER_MAINTENANCE is set by `CREATE_WORK_ORDER` and released by `COMPLETE_WORK_ORDER`.

Enum values: `roomType` OFFICE, MEETING, LAB, STORAGE, SERVER, OTHER.
Room `status` AVAILABLE, OCCUPIED, MAINTENANCE, UNAVAILABLE.
Asset `category` IT_EQUIPMENT, FURNITURE, HVAC, ELECTRICAL, PLUMBING, VEHICLE, SAFETY, OTHER.
Asset `status` AVAILABLE, ASSIGNED, UNDER_MAINTENANCE, RETIRED.

## Calling PL/SQL procedures

`AssetProcedureRepository` calls `ADD_ASSET`, `AssignmentProcedureRepository` calls `ASSIGN_ASSET` and
`RETURN_ASSET`, and `MaintenanceProcedureRepository` calls `CREATE_WORK_ORDER`, `COMPLETE_WORK_ORDER` and
`LOG_ACTIVITY`, all with Spring's `SimpleJdbcCall`. The call runs on the same
connection and transaction as the JPA work; the procedure never commits, Spring does.
Procedure errors (`ORA-20001` to `ORA-20032`) are converted to HTTP 400 / 404 / 409 by
`OracleProcedureErrors`. Later phases call the other procedures the same way.

Errors always have the shape
`{ timestamp, status, error, message, path, fieldErrors? }`.
