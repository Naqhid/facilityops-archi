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

Enum values: `roomType` OFFICE, MEETING, LAB, STORAGE, SERVER, OTHER.
`status` AVAILABLE, OCCUPIED, MAINTENANCE, UNAVAILABLE.

Errors always have the shape
`{ timestamp, status, error, message, path, fieldErrors? }`.
