# Phase 8: Maintenance Requests and Work Orders

## Schema and procedure check

`MAINTENANCE_REQUESTS`, `WORK_ORDERS` and the procedures from Phase 2 are used as they are. **No database change, no new or changed procedure.**

| Requested | Database | Decision |
|---|---|---|
| Priority Low / Medium / High / Critical | `priority` with a check constraint | enum `Priority` |
| Status Open / In Progress / Resolved / Closed | `status` with a check constraint | enum `RequestStatus` |
| **Estimated cost** | **no column** (`WORK_ORDERS` has only `cost`) | not supported. Only the **actual cost** is recorded, when the work order is completed |
| Actual cost | `cost` (required when COMPLETED) | set by `COMPLETE_WORK_ORDER` |
| Technician | `assigned_to` references `EMPLOYEES` | any active employee (the schema has no technician role) |
| Work order status | PENDING, IN_PROGRESS, COMPLETED, CANCELLED | CANCELLED exists, but no procedure sets it, so cancellation is not offered |
| Create request | no procedure | JPA insert. The number `MR-yyyy-nnnn` comes from `SEQ_REQUEST_NO`; the dashboard entry is written by the existing `LOG_ACTIVITY` procedure |
| Start work (PENDING to IN_PROGRESS) | no procedure | a plain status update in Java (no other table changes) |

Procedures reused: `CREATE_WORK_ORDER`, `COMPLETE_WORK_ORDER`, `LOG_ACTIVITY`. None was duplicated.

## Status flow

```
Request   OPEN ──CREATE_WORK_ORDER──> IN_PROGRESS ──COMPLETE_WORK_ORDER──> RESOLVED ──close──> CLOSED
            └──────────────────────────close (no work needed)──────────────────────────────────┘

Work order            PENDING ──start──> IN_PROGRESS ──COMPLETE_WORK_ORDER──> COMPLETED
                         └────────────COMPLETE_WORK_ORDER (skipping "start")──────┘

Asset (when the request names one)
  AVAILABLE ──CREATE_WORK_ORDER──> UNDER_MAINTENANCE ──COMPLETE_WORK_ORDER──> AVAILABLE
  An ASSIGNED asset keeps its status (assignment data stays valid).
```

## Maintenance requests (`/api/maintenance-requests`)

| Method | Path | Notes |
|---|---|---|
| GET | `/api/maintenance-requests` | filters `buildingId`, `roomId`, `assetId`, `priority`, `status`, `q` |
| GET | `/api/maintenance-requests/{id}` | |
| POST | `/api/maintenance-requests` | ADMIN or MANAGER |
| PUT | `/api/maintenance-requests/{id}` | ADMIN or MANAGER |
| POST | `/api/maintenance-requests/{id}/close` | ADMIN or MANAGER |

No DELETE, so the maintenance history is preserved.

| Rule | HTTP |
|---|---|
| Building, room, asset or requester does not exist | 404 |
| The room must belong to the building | 400 |
| The asset must belong to the building, and must not be retired | 400 |
| If the asset is kept in a room and a different room is chosen | 400 |
| If the asset is kept in a room and no room is chosen, that room is used | (automatic) |
| The requester must be an active employee (checked on create, and on update only when changed) | 400 |
| OPEN: every field can be edited | |
| IN_PROGRESS: only title, description, priority. A changed building, room, asset or requester | 409 |
| RESOLVED or CLOSED cannot be edited | 409 |
| Close is allowed from OPEN and RESOLVED. An IN_PROGRESS request must have its work order completed first | 409 |

Why the IN_PROGRESS lock: `CREATE_WORK_ORDER` has already put the asset under maintenance based on the request, so moving the request to another asset would leave the first asset stuck.

## Work orders (`/api/work-orders`)

| Method | Path | Who |
|---|---|---|
| GET | `/api/work-orders`, `/api/work-orders/{id}` | any signed-in user. Filters `requestId`, `status`, `technicianId`, `q` |
| POST | `/api/work-orders` | ADMIN, MANAGER. Converts a request (`CREATE_WORK_ORDER`) |
| PUT | `/api/work-orders/{id}` | ADMIN, MANAGER. Technician, description, scheduled date; PENDING or IN_PROGRESS only |
| POST | `/api/work-orders/{id}/start` | ADMIN, MANAGER, or the assigned TECHNICIAN |
| POST | `/api/work-orders/{id}/complete` | ADMIN, MANAGER, or the assigned TECHNICIAN. Body `{cost}` (`COMPLETE_WORK_ORDER`) |

No DELETE, so work order history is preserved.

Technician rule: a user with role TECHNICIAN may start or complete only work orders assigned to the employee linked to their account (`USERS.EMPLOYEE_ID`). Otherwise the API returns 403. In the sample data `rahul.v` is linked to `EMP-002`, who is the technician on `WO-2026-0001` and others.

Procedure errors go through `OracleProcedureErrors`:

| Oracle code | Meaning | HTTP |
|---|---|---|
| 20020 | request not found | 404 |
| 20021 | request is not OPEN | 409 |
| 20022 | request already has a work order (also blocked by `uq_wo_request`) | 409 |
| 20023 | technician not found or not active | 400 |
| 20024 | work description missing | 400 |
| 20030 | work order not found | 404 |
| 20031 | work order already completed or cancelled | 409 |
| 20032 | invalid cost | 400 |

## Transactions

- The procedures never commit; Spring's `@Transactional` does. If the read-back after a procedure fails, the procedure's changes roll back with it.
- **Stale cache guard:** the procedures change several tables directly in the database. So before calling them, the service reads only plain values (the technician's id for the ownership check), never entities. The response is built from a fresh read after the call, and shows the request already IN_PROGRESS or RESOLVED.
- Creating a request, closing it and starting a work order each call `LOG_ACTIVITY` in the same transaction.

## Frontend

| Route | Page |
|---|---|
| `/maintenance-requests` | list with filters (building, room, asset, priority, status), search, sort, pagination; create and edit dialogs; view with the linked work order; "Work order" button for OPEN requests; Close |
| `/work-orders` | list with filters (status, technician), search, sort, pagination; create, edit, Start and Complete actions |
| `/work-orders/:id` | **details view**: progress steps, work details, cost, dates, technician and the maintenance request behind it, with Edit, Start and Complete |

- The sidebar has a new "Maintenance" section. Breadcrumbs for the details page read Home > Maintenance > Work Orders > Details.
- Buttons follow the roles: create, edit, close and convert for ADMIN and MANAGER; start and complete also for TECHNICIAN. The login response has no employee id, so the UI cannot tell which work orders belong to a technician; it shows the buttons and the server answers 403 for others' work orders.
- The priority column is not sortable. The database would sort the words alphabetically (Critical, High, Low, Medium), which is not severity order. Use the priority filter instead.
- Work order creation, edit and completion dialogs live in `components/WorkOrderForms.tsx` and are shared by the three pages.

Files:

- Backend: `Priority`, `RequestStatus`, `WorkOrderStatus`, `MaintenanceRequest`, `WorkOrder`; `MaintenanceRequestRepository`, `MaintenanceRequestSpecifications`, `WorkOrderRepository`, `WorkOrderSpecifications`, `MaintenanceProcedureRepository`; `dto/maintenance/*`, `dto/workorder/*`; `MaintenanceRequestService`, `WorkOrderService`; the two controllers.
- Frontend: `types/maintenance.ts`, `types/workOrder.ts`; `api/maintenanceRequests.ts`, `api/workOrders.ts`; the three pages and `components/WorkOrderForms.tsx`; additive changes to `hooks/useLookups.ts`, `utils/options.ts`, `context/AuthContext.tsx` (new `canWork` flag), `layouts/Breadcrumbs.tsx`, `routes/navigation.ts`, `routes/AppRoutes.tsx`.

## Not yet verified (nothing has been executed)

Needs compilation, a real Oracle database and a running backend:

1. Backend compiles; `npm run build` type-checks.
2. `SimpleJdbcCall` for `CREATE_WORK_ORDER` (two OUT parameters, one NUMBER and one VARCHAR2), `COMPLETE_WORK_ORDER` (no OUT parameter) and `LOG_ACTIVITY`; null date handling.
3. `SELECT seq_request_no.NEXTVAL FROM dual` through a Spring Data native query, and the generated numbers (the sequence starts at 1000, so the first is `MR-2026-1000`).
4. Specification queries with LEFT joins on room and asset, and sorting by `room.roomNumber`, `asset.assetCode`, `requestedBy.fullName`, `request.requestNo`, `assignedTo.fullName`.
5. The `ORA-200xx` message extraction and the mapping above.
6. That the response after each procedure shows the new request and asset state (the fresh read after the call).
7. The technician ownership check (`rahul.v` and `EMP-002`).
8. A visual check of the three pages and the dialogs.

Checks to run once it starts (sample data: 8 requests, 4 work orders):

1. Create a request for building HQ, room 201, asset `AST-0007`: number `MR-2026-1000`, status Open. Pick a room from another building: 400. Pick an asset from another building: 400.
2. "Work order" on that request with technician `EMP-003`: request becomes In progress, asset `AST-0007` becomes Under maintenance, a PENDING work order appears. Try again through the API: 409.
3. Edit the request: title and priority change; changing the building returns 409.
4. Start the work order, then Complete it with cost 1500: request Resolved, asset Available, completion date today. Complete again: 409.
5. Close the resolved request: Closed. Closing an In-progress request (for example `MR-2026-0002`): 409.
6. Sign in as `rahul.v` (TECHNICIAN): start and complete a work order assigned to `EMP-002` works; one assigned to `EMP-003` (for example `WO-2026-0003`) returns 403. No create or edit buttons.
7. Sign in as `meera.n` (VIEWER): no action buttons anywhere; direct write calls return 403.
8. Open `/work-orders/1`: details and progress show; the breadcrumb links back to the list.
