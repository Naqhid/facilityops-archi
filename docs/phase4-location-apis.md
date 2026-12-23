# Phase 4: Building, Floor and Room APIs

No database change. The Phase 2 tables `BUILDINGS`, `FLOORS` and `ROOMS` are used exactly as created.

## Mapping to the schema

| Entity | Table | Notes |
|---|---|---|
| `Building` | `buildings` | `building_code` unique |
| `Floor` | `floors` | `@ManyToOne` to `Building` through `building_id`; unique `(building_id, floor_number)` |
| `Room` | `rooms` | `@ManyToOne` to `Floor` through `floor_id`; unique `(floor_id, room_number)`; enums `RoomType` and `RoomStatus` match `ck_rooms_type` and `ck_rooms_status` |

## Rules enforced

| Rule | Where | HTTP |
|---|---|---|
| Building code unique (case-insensitive, stored upper case) | `BuildingService` and `uq_buildings_code` | 409 |
| Floor number unique within a building | `FloorService` and `uq_floors_bld_no` | 409 |
| Room number unique within a floor (stored upper case) | `RoomService` and `uq_rooms_floor_no` | 409 |
| Delete building: blocked by floors, assets, maintenance requests | `BuildingService` with `DependencyCheck` | 409 |
| Delete floor: blocked by rooms | `FloorService` | 409 |
| Delete room: blocked by assets, maintenance requests | `RoomService` | 409 |
| A floor that has rooms cannot move to another building | `FloorService.update` | 409 |
| A room used by assets or requests cannot move to another building | `RoomService.update` | 409 |
| Missing building or floor in a request body | services | 404 |
| Field validation (required, lengths, ranges, enum values) | request DTOs and `GlobalExceptionHandler` | 400 |

The service checks give a readable message such as
`Cannot delete building HQ: it still has 4 floor(s), 15 asset(s).`
The database foreign keys stay as the safety net: a concurrent change that slips past the check surfaces as ORA-02292 and is returned as 409.

Why the two "move" rules exist: assets and maintenance requests store `building_id` and `room_id` separately. Moving a used room or floor to another building would leave them pointing at a room in a different building than their own `building_id`.

## Data access

- List endpoints use JPA `Specification` objects (`BuildingSpecifications`, `FloorSpecifications`, `RoomSpecifications`). Every filter is optional, so no "null parameter" SQL is needed.
- Search is case-insensitive "contains". `%` and `_` typed by the user are escaped (`SearchSupport`).
- Floor and room lists load the parent building in the same query (`@EntityGraph`), so there is no extra query per row.
- Sort properties are whitelisted per module (`PageableSupport`).
- The dependent-record counts for `assets` and `maintenance_requests` are native `COUNT(*)` queries, because those entities arrive in Phase 5 and Phase 8. They keep working unchanged afterwards.

## Not yet verified (nothing has been executed)

Compile and database testing are still required for:

1. Project compiles (`mvn clean package`).
2. Application starts against Oracle (entity mapping, `@Generated` timestamps).
3. Specification queries: search with `q`, floor-number search (cast of NUMBER to text on Oracle) and sorting by nested paths such as `floor.building.buildingCode`.
4. Native count queries against `assets` and `maintenance_requests`.
5. Delete and duplicate scenarios returning 409, and enum errors returning 400.

Suggested Postman checks once it runs: create building, duplicate building code (409), create floor, duplicate floor number (409), create room, delete floor with rooms (409), delete building with floors (409), list rooms filtered by `buildingId` and `floorId`, sort with an invalid property (400), call a write endpoint as `meera.n` (VIEWER, 403).
