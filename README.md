# FacilityOps

Facility and asset management system (portfolio project).
React + TypeScript + Tailwind, Spring Boot (Java 17), Oracle SQL/PL/SQL.

## Structure

```
Archibus/
├── backend/    Spring Boot REST API (Maven)
├── frontend/   React + TypeScript + Tailwind (Vite)
├── database/   Oracle SQL and PL/SQL scripts
├── deploy/     Nginx and systemd configs (Phase 10)
└── docs/       Notes and diagrams
```

## Status

- [x] Phase 1: Project structure and environment setup
- [x] Phase 2: Oracle schema, sample data and PL/SQL (`database/`, `docs/phase2-database.md`)
- [x] Phase 3: Spring Boot foundation, JWT authentication, Department API
- [x] Phase 4: Building, Floor and Room APIs (`docs/phase4-location-apis.md`)
- [x] Phase 5: Asset APIs with the `ADD_ASSET` procedure (`docs/phase5-assets.md`)

Code has not been compiled or run against Oracle yet.
