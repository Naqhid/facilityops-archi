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
└── docs/       Notes for each phase
```

## Status

- [x] Phase 1: Project structure and environment setup
- [x] Phase 2: Oracle schema, sample data and PL/SQL (`database/`, `docs/phase2-database.md`)
- [x] Phase 3: Spring Boot foundation, JWT authentication, Department API
- [x] Phase 4: Building, Floor and Room APIs (`docs/phase4-location-apis.md`)
- [x] Phase 5: Asset APIs with the `ADD_ASSET` procedure (`docs/phase5-assets.md`)
- [x] Phase 6: React frontend for login, dashboard and the five master pages (`docs/phase6-frontend.md`)
- [x] Phase 7: Employees, asset assignment and assignment history, backend and frontend (`docs/phase7-employees-assignments.md`)
- [x] Phase 8: Maintenance requests and work orders, backend and frontend (`docs/phase8-maintenance-workorders.md`)
- [x] Phase 9: Dashboard with charts, five reports with filters, CSV / Excel / PDF export (`docs/phase9-dashboard-reports.md`)

Code has not been compiled or run against Oracle yet.

## Frontend (`frontend/`)

Requires Node.js 20 or later.

```
cd frontend
copy .env.example .env.local      (set VITE_API_BASE_URL if the API is not on http://localhost:8080/api)
npm install
npm run dev                       (http://localhost:5173)
npm run build                     (type check + production build into dist/)
```

Pages: login, dashboard, departments, employees, buildings, floors, rooms, assets, asset assignment,
assignment history, maintenance requests, work orders and work order details, plus the dashboard (charts built with
Recharts) and five reports with export. Details in `docs/phase6-frontend.md`, `docs/phase7-employees-assignments.md`,
`docs/phase8-maintenance-workorders.md` and `docs/phase9-dashboard-reports.md`.

## Backend (`backend/`)

See `backend/README.md` for environment variables, the package layout and the API list.
