# Phase 6: React Frontend

Stack: React 18, TypeScript, Vite 5, Tailwind CSS 3, React Router 6, Axios, Context API. One icon library, `lucide-react`. Toasts, modals and tables are built in the project.

The frontend uses only the existing backend endpoints and DTO fields. The backend was not changed.

## Pages and routes

| Route | Page | Backend used |
|---|---|---|
| `/login` | Login | `POST /api/auth/login` |
| `/` | Dashboard | list endpoints of departments, buildings, floors, rooms, assets (`totalElements`), plus assets filtered by each status |
| `/departments` | Departments | `/api/departments` |
| `/buildings` | Buildings | `/api/buildings` |
| `/floors` | Floors (filter by building) | `/api/floors` |
| `/rooms` | Rooms (filter by building, floor, type, status) | `/api/rooms` |
| `/assets` | Assets (filter by building, room, category, status) | `/api/assets` |

All routes except `/login` are protected. Maintenance requests, work orders, employees, assignments and reports are not in the frontend because their APIs do not exist yet.

The dashboard has no backend endpoint of its own yet. It shows counts taken from the list endpoints (a page of size 1 returns `totalElements`). A dedicated dashboard endpoint is planned for the dashboard and reports phase.

## Folder structure (`frontend/src`)

| Folder | Content |
|---|---|
| `api/` | `client.ts` (Axios instance, interceptors), `crud.ts` (generic list / get / create / update / remove), one file per module, `dashboard.ts` |
| `types/` | TypeScript types that mirror the backend DTOs |
| `context/` | `AuthContext` (session, login, logout, `canWrite`), `ToastContext` |
| `hooks/` | `usePagedList`, `useCrudActions`, `useFormValues`, `useLookups`, `useLoad`, `useDebounce`, `useAuth`, `useToast` |
| `components/` | `DataTable`, `Pagination`, `Modal`, `FormModal`, `ConfirmDialog`, `DetailModal`, `FormFields`, `FilterSelect`, `SearchInput`, `Badge`, `StatCard`, `RowActions`, `States` |
| `layouts/` | `AppLayout`, `Sidebar`, `Topbar`, `Breadcrumbs` |
| `routes/` | `AppRoutes`, `ProtectedRoute`, `navigation.ts` (one list drives sidebar, breadcrumbs and routes) |
| `pages/` | one TSX file per page; each master page contains its own form component |
| `utils/` | formatting, validation, error handling, storage, JWT expiry check, dropdown option lists |

## How the frontend talks to the backend

1. `api/client.ts` creates one Axios instance. The base URL comes from `VITE_API_BASE_URL` (default `/api`).
2. A request interceptor adds `Authorization: Bearer <token>` from `localStorage`.
3. A response interceptor, on any 401 other than the login call, clears the session. `ProtectedRoute` then sends the user to `/login`, which shows "Your session has ended".
4. List calls send `page`, `size`, `q`, filters and repeated `sort=property,direction` parameters. A tie-breaker sort on the id column is always added, so Oracle returns a stable order and no row repeats or disappears between pages.
5. Errors use the backend shape `{message, fieldErrors}`. `fieldErrors` appear under the matching inputs, other messages in the form banner or a toast. 409 messages such as "Cannot delete building HQ: it still has 4 floor(s)" are shown as they come from the server.

## Behaviour of every master page

- Server-side search (debounced 350 ms), sorting by clicking a column header, pagination with 10 / 25 / 50 rows.
- Loading indicator, empty state and error state with a retry button.
- Add and edit in a modal with client-side checks that mirror the backend validation, then server validation on top.
- View in a read-only modal.
- Delete asks for confirmation, then shows a success or error toast.
- Users with the VIEWER or TECHNICIAN role see no add, edit or delete buttons (the backend rejects those calls anyway with 403).

Page specifics:

- **Floors:** floor 0 is labelled "Ground floor".
- **Rooms:** the form picks the building first, then the floor. The floor filter is enabled after a building is chosen.
- **Assets:** the form picks the building, then an optional room from that building. In edit mode the status can be switched only between Available and Retired; Assigned and Under maintenance are shown read-only because the backend sets them. The currency format is INR (`utils/format.ts`).

## Authentication

- Login stores the JWT and user profile in `localStorage`, so a page reload keeps the session. If the stored token has expired, it is discarded at startup.
- Trade-off: `localStorage` can be read by any script running on the page. React escapes all rendered text, and the app never injects raw HTML.
- Logout clears the stored session. The token itself stays valid on the server until it expires (stateless JWT).

## Known limits

- Dropdowns show at most 100 entries (the backend page size limit): buildings, floors of one building, rooms of one building.
- Only the first page of lookup data is loaded; no "type to search" dropdown yet.
- No automated tests were written.

## Environment

`frontend/.env.example` documents `VITE_API_BASE_URL`. Copy it to `frontend/.env.local` for development. The value is read at build time, so production builds need it set before `npm run build` (or left unset to use `/api` behind Nginx).

## Not yet verified (nothing has been executed)

1. `npm install` and `npm run build` (TypeScript compile, Tailwind build) have never run. Expect to fix small type errors on the first build.
2. No page has been opened in a browser. Layout, collapsing sidebar, mobile drawer and responsive tables need a visual check.
3. No call has reached the backend. The contract was checked by reading the Java DTOs, sort whitelists and filter names, but real requests may still show differences.
4. The `lucide-react` icon names (`Network`, `DoorOpen`, `Building2`, `Layers`, and others) are pinned to version 0.468.x.

Checks to run once it starts:

1. Sign in as `admin` with the `INITIAL_USER_PASSWORD` you set for the backend.
2. Dashboard counts match the sample data (3 buildings, 8 floors, 17 rooms, 15 assets, 5 departments).
3. For each master page: search, sort a column, change page size, add, edit, view, delete.
4. Delete a building that has floors, and an asset with assignment history. Both must show a 409 message as a toast.
5. Sign in as `meera.n` (VIEWER). No add, edit or delete buttons should be visible.
6. Break the token (edit it in the browser storage) and reload a page. The app should return to the login page.
