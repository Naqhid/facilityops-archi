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

## API (Phase 3)

| Method | Path | Access |
|---|---|---|
| POST | `/api/auth/login` | public |
| GET | `/api/auth/me` | authenticated |
| GET | `/api/departments?q=&page=0&size=10&sort=name,asc` | authenticated |
| GET | `/api/departments/{id}` | authenticated |
| POST / PUT / DELETE | `/api/departments[/{id}]` | ADMIN, MANAGER |
| GET | `/actuator/health` | public |

Errors always have the shape
`{ timestamp, status, error, message, path, fieldErrors? }`.
