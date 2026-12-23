# Phase 9: Dashboard and Reports

## What was added

No database change and no existing module was modified apart from small additive edits (listed at the end). All numbers come from SQL on the Phase 2 tables; the frontend has no hardcoded chart values.

## Dashboard

`GET /api/dashboard?months=12` (any signed-in user). One response contains everything on the page:

| Part | Content | Source |
|---|---|---|
| `totals` | buildings, floors, rooms, employees, assets, available assets, assigned assets, assets under maintenance, open maintenance requests, work orders in progress, work orders completed | one SQL statement with scalar sub-selects (a single database round trip) |
| `assetsByStatus`, `assetsByCategory` | counts per enum value | `GROUP BY status`, `GROUP BY category` on `ASSETS` |
| `requestsByPriority`, `requestsByStatus` | counts per enum value | `GROUP BY` on `MAINTENANCE_REQUESTS` |
| `workOrdersByStatus` | counts per enum value | `GROUP BY status` on `WORK_ORDERS` |
| `monthlyActivity` | per month: requests created, work orders created, work orders completed | `GROUP BY TO_CHAR(created_at, 'YYYY-MM')`, and `completion_date` for completed. `months` is 1 to 24 (clamped) and ends with the current month; months without activity appear with 0 |
| `recentActivity` | the 10 newest rows of `ACTIVITY_LOG` | `ORDER BY created_at DESC FETCH FIRST 10 ROWS ONLY` |

Every possible enum value is present in each grouped list (zero counts included), so the charts always have the same shape. "Open maintenance requests" means status OPEN.

Frontend (`/`): 11 summary cards in three groups (Facilities, Assets, Maintenance), each linking to its page; five charts (asset status doughnut, assets by category bars, requests by priority columns, requests by status doughnut, work orders by status columns); a monthly activity line chart with a 6 / 12 / 24 month selector; recent activity list; a Refresh button. Charts are drawn with Recharts (new dependency, `recharts` in `package.json`) with animation turned off.

## Reports

All reports are read-only, open to any signed-in user, and use a fixed sort order (so paging is stable and there is no user-controlled `ORDER BY`).

| Report | Endpoint | Filters | Date range applies to | Fixed order |
|---|---|---|---|---|
| Asset Register | `/api/reports/asset-register` | `buildingId`, `category`, `assetStatus`, `from`, `to` | purchase date | asset code |
| Asset Assignment | `/api/reports/asset-assignments` | `buildingId`, `category`, `assignmentStatus` (ACTIVE / RETURNED), `from`, `to` | assignment date | newest first |
| Maintenance Request | `/api/reports/maintenance-requests` | `buildingId`, `category`, `priority`, `requestStatus`, `from`, `to` | reported date | newest first |
| Work Order | `/api/reports/work-orders` | `buildingId`, `category`, `priority`, `workOrderStatus`, `from`, `to` | creation date | newest first |
| Building and Room Summary | `/api/reports/building-summary` | `buildingId` | not used | building code |

Notes on the filters:

- `from` and `to` are inclusive dates (`yyyy-MM-dd`). `from` after `to` returns 400. Parameters a report does not use are ignored.
- `category` always means the **asset's** category. In the assignment report, `buildingId` is the asset's building. In the request and work order reports, `buildingId` and `priority` belong to the maintenance request, and choosing a category leaves out requests without an asset.
- Paging uses `page` (0-based) and `size` (default 20, maximum 100), like the other list endpoints.

Response shape for every report:

```json
{ "content": [ ... rows ... ], "page": 0, "size": 20, "totalElements": 15, "totalPages": 1,
  "summary": { "total": 15, "totalCost": 2618200.00 } }
```

`summary` covers the whole filtered result, not just the visible page. Keys per report:

| Report | summary keys |
|---|---|
| Asset Register | `total`, `totalCost` |
| Asset Assignment | `total`, `active`, `returned` |
| Maintenance Request | `total`, `open`, `inProgress`, `resolved`, `closed` |
| Work Order | `total`, `completed`, `totalCost` (sum of actual costs) |
| Building Summary | `total` (buildings), `totalRooms`, `totalAssets`, `totalAssetValue` |

Building Summary columns: floors, rooms, total capacity, assets, available / assigned / under maintenance assets, asset value (purchase cost of assets that are not retired), open requests (OPEN and IN_PROGRESS) and active work orders (PENDING and IN_PROGRESS). Only fields that exist in the schema are used; "days held" in the assignment report is computed in SQL from the two assignment dates.

## Export

`GET /api/reports/{asset-register|asset-assignments|maintenance-requests|work-orders|building-summary}/export?format=csv|xlsx|pdf` plus the same filters as the report.

| Format | How it is produced |
|---|---|
| CSV | UTF-8 with a byte order mark (so Excel shows accents correctly), comma separated, quoted when needed. Text cells that start with `=`, `+`, `-` or `@` get a leading `'` to prevent spreadsheet formula injection |
| Excel (.xlsx) | a minimal Office Open XML workbook written with `java.util.zip` (no library): bold header row, numbers stored as numbers, text as inline strings, column widths, summary lines below the data |
| PDF | a landscape A4 table written directly in PDF syntax with the built-in Helvetica fonts: title, generated time, summary line, header row repeated on every page, "Page x of y". Latin-1 text only (other characters print as `?`); long values are cut with "..." |

- No new backend dependency was added for exports. OpenPDF and Apache POI would give richer files but add libraries; this is a trade-off, not a limitation of the data.
- An export holds up to **5000 rows**. When more rows match, the file says so (Excel and PDF) and the user should narrow the filters.
- The frontend downloads through the Axios client so the JWT header is sent, then saves the file (`utils/download.ts`). File names are `{report}-{yyyy-MM-dd}.{ext}`. Error messages from the server are read out of the response body.
- Export buttons are disabled when the filtered report has no rows.

## Frontend

| Route | Page |
|---|---|
| `/` | Dashboard |
| `/reports/asset-register` | Asset Register |
| `/reports/asset-assignments` | Assignment Report |
| `/reports/maintenance-requests` | Request Report |
| `/reports/work-orders` | Work Order Report |
| `/reports/building-summary` | Building Summary |

The sidebar has a new "Reports" section. Each report page has filter controls (building, category, status, priority, date range), a Reset button, a totals strip, a responsive table with pagination, and CSV / Excel / PDF buttons. They share `components/report/ReportParts.tsx` and `hooks/useReport.ts`; the report tables are not sortable because the order is fixed by the backend.

## Backend layout

`DashboardController` / `DashboardService` / `DashboardRepository` (JDBC), `ReportController` / `ReportService` / `ReportRepository` (JDBC with named parameters), `dto/dashboard`, `dto/report`, and the `export` package (`ReportTable`, `CsvExporter`, `XlsxExporter`, `PdfExporter`, `ReportExporter`).

SQL safety: report SQL is built only from fixed text. Every filter value (ids, enum names, dates) is a bind parameter. The paging clause is `OFFSET :rowOffset ROWS FETCH NEXT :rowLimit ROWS ONLY` (Oracle 12c or later).

## Additive edits to existing files

`GlobalExceptionHandler.java` (a query parameter that cannot be converted, such as an unknown enum value in a report filter, now returns the field error "Invalid value" instead of Spring's technical message), `DataTable.tsx` (the Actions column is now optional), `StatCard.tsx` (two more colours), `api/crud.ts` (`cleanParams` exported and typed more loosely), `utils/format.ts` (`formatNumber`), `routes/navigation.ts`, `routes/AppRoutes.tsx`, `package.json` (`recharts`). The previous dashboard code (which counted rows through the list endpoints) was replaced.

## Not yet verified (nothing has been executed)

Needs compilation, a real Oracle database, and a browser:

1. `mvn clean package`; `npm install` (new package `recharts`) and `npm run build`.
2. Every report and dashboard SQL statement on Oracle: the `FETCH FIRST ? ROWS ONLY` bind, `OFFSET ... FETCH NEXT` with named parameters, the quoted aliases (`"total"`, `"totalCost"`) coming back with exactly that case, `TO_CHAR(..., 'YYYY-MM')`, and the date arithmetic for `days held`.
3. Binding of the filter record from the query string (enum and `yyyy-MM-dd` date conversion).
4. The three export writers. The generated `.xlsx` must open in Excel without a repair prompt and the PDF in a viewer; both were written by hand and never opened.
5. Recharts rendering, sizes on mobile, and the colours.
6. Whether the PDF column widths and truncation look acceptable with real data.

Checks to run once it starts (with the untouched sample data):

| Check | Expected |
|---|---|
| Dashboard cards | buildings 3, floors 8, rooms 17, employees 10, assets 15, available 10, assigned 3, under maintenance 1, open requests 4, work orders in progress 1, completed 2 |
| Assets by category | IT equipment 6, Furniture 3, HVAC 2, Electrical 2, Safety 1, Vehicle 1 |
| Requests by priority | Low 2, Medium 2, High 2, Critical 2 |
| Requests by status | Open 4, In progress 2, Resolved 1, Closed 1 |
| Work orders by status | Pending 1, In progress 1, Completed 2 |
| Monthly chart (12 months) | Oct 2026: 1 request, 1 work order created, 1 completed. Nov 2026: 1, 1, 1. Dec 2026: 6 requests, 2 work orders created, 0 completed |
| Asset Register | 15 rows, total cost 2,618,200. Filter category HVAC: 2 rows |
| Assignment Report | 6 rows: 3 active, 3 returned |
| Request Report | 8 rows. Filter priority Critical: 2 rows. Reported from 2026-12-20 to 2026-12-22: 3 rows (`MR-2026-0005`, `0007`, `0008`) |
| Work Order Report | 4 rows, 2 completed, total actual cost 4,700 |
| Building Summary | 3 rows, 17 rooms, 15 assets, asset value 2,576,200 |
| Export | for each report download CSV, Excel and PDF with and without a filter; open them; check the row count against the screen; check a 'from' later than 'to' returns a readable error |
| Roles | all pages readable as `meera.n` (VIEWER); no write actions exist in this phase |
