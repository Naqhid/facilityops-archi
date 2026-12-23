# Phase 5: Asset Management APIs

## Schema change

`ASSETS` had no `description` column in Phase 2, but the asset record needs one. `description VARCHAR2(1000)` (nullable) was added to `database/02_schema.sql`. Nothing had been run on a database yet, so no migration script was created.
If you already created the tables somewhere, run once:

```sql
ALTER TABLE assets ADD (description VARCHAR2(1000));
```

The `ADD_ASSET` procedure was **not** changed (it has no description parameter), and no other table changed.

## Endpoints

Reads need any valid login. POST / PUT / DELETE need ADMIN or MANAGER.

| Method | Path | Result |
|---|---|---|
| GET | `/api/assets` | Page of assets. Filters: `buildingId`, `roomId`, `category`, `status`, `q`. Paging: `page`, `size`, `sort` |
| GET | `/api/assets/{id}` | One asset, 404 if missing |
| POST | `/api/assets` | 201 with the created asset |
| PUT | `/api/assets/{id}` | Updated asset |
| DELETE | `/api/assets/{id}` | 204 |

Create body:

```json
{
  "assetCode": "AST-0016",
  "name": "Dell Latitude 5540 Laptop",
  "category": "IT_EQUIPMENT",
  "description": "Spare laptop for new joiners",
  "purchaseDate": "2026-11-20",
  "cost": 78500.00,
  "buildingId": 1,
  "roomId": 9
}
```

Update body: the same fields plus an optional `"status": "RETIRED"`.

Response fields: `assetId, assetCode, name, category, description, purchaseDate, cost, status, buildingId, buildingCode, buildingName, roomId, roomNumber, floorNumber, createdAt, updatedAt`. The three room fields are `null` for building-level assets.

## How create works

```
POST /api/assets
  AssetController          reads the JWT user name, validates the body (Bean Validation)
  AssetService.create      @Transactional
    AssetProcedureRepository.addAsset  -> SimpleJdbcCall -> ADD_ASSET (PL/SQL)
         validates input, building, room-in-building; inserts AVAILABLE asset; writes activity_log
    AssetRepository.findById            reads the new row back with JPA
    saveAndFlush                        stores the description (only when provided)
  Spring commits
```

`ADD_ASSET` never commits; the Spring transaction does. If anything fails after the procedure ran, Spring rolls back the procedure's insert too.

## Business rules

| Rule | Enforced by | HTTP |
|---|---|---|
| Asset code unique, stored upper case | `ADD_ASSET` (create), `AssetService` (update), `uq_assets_code` | 409 |
| Building must exist | `ADD_ASSET` (create), `AssetService` (update) | 404 |
| Room must exist | `AssetService` (update); a missing room on create is reported by the procedure | 404 on update, 400 on create |
| Room must belong to the selected building | `ADD_ASSET` (create), `AssetService` (update) | 400 |
| Cost >= 0, up to 10 digits and 2 decimals; purchase date not in the future | request DTO validation | 400 |
| Category and status must be valid enum values | JSON binding, error lists allowed values | 400 |
| Manual status change only AVAILABLE <-> RETIRED | `AssetService.changeStatus` | 409 |
| Delete blocked by assignment history or maintenance requests | `AssetService.delete` with `DependencyCheck`; FK ORA-02292 as safety net | 409 |

A missing room on create comes from `ADD_ASSET` as `ORA-20003` ("Room N does not exist in building M"), which is a 400.

### Procedure error mapping (`OracleProcedureErrors`)

| Oracle code | Meaning | HTTP |
|---|---|---|
| 20001 | invalid input | 400 |
| 20002 | building not found | 404 |
| 20003 | room not in that building | 400 |
| 20004 | duplicate asset code | 409 |
| 20005 | constraint violation | 400 |
| 20010 / 20020 / 20030 | asset / request / work order not found | 404 |
| 20011 / 20014 / 20021 / 20022 / 20031 | state conflicts | 409 |
| 20012 / 20015 / 20023 / 20024 / 20032 | invalid employee, date, technician, description, cost | 400 |

The message text comes from the procedure. Any other database error goes to `GlobalExceptionHandler`.

## Files

- `entity`: `Asset`, `AssetCategory`, `AssetStatus`
- `repository`: `AssetRepository`, `AssetSpecifications`, `AssetProcedureRepository`
- `dto/asset`: `AssetCreateRequest`, `AssetUpdateRequest`, `AssetResponse`
- `service`: `AssetService`; `controller`: `AssetController`
- `exception`: `OracleProcedureErrors` (new, reused by later phases)

No completed module was changed.

## Not yet verified (nothing has been executed)

1. Project compiles (`mvn clean package`).
2. `SimpleJdbcCall` against Oracle: parameter order and types for `ADD_ASSET`, the OUT parameter `P_ASSET_ID`, and that it joins the JPA transaction.
3. The text extracted from `ORA-200xx` error messages, and the 400 / 404 / 409 mapping.
4. Asset list queries: search, filters, sorting by `room.roomNumber` (left join) and `building.name`.
5. Delete counts against `asset_assignments` and `maintenance_requests`.

Suggested Postman checks once it runs: create an asset, create again with the same code (409), create with a room from another building (400), create with an unknown building (404), update the status to ASSIGNED (409), retire and restore an asset, delete an asset with assignment history such as `AST-0001` (409), delete a new asset (204), list with each filter, sort by an invalid property (400), and write as `meera.n` (VIEWER, 403).
