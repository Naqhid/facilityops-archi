/** Mirrors dto.report.ReportResponse. `summary.total` is the number of rows of the whole filtered result. */
export interface ReportResponse<T> {
  content: T[];
  page: number;
  size: number;
  totalElements: number;
  totalPages: number;
  summary: Record<string, number>;
}

export type ReportSlug =
  | 'asset-register'
  | 'asset-assignments'
  | 'maintenance-requests'
  | 'work-orders'
  | 'building-summary';

export type ExportFormat = 'csv' | 'xlsx' | 'pdf';

/** Mirrors dto.report.AssetRegisterRow. */
export interface AssetRegisterRow {
  assetId: number;
  assetCode: string;
  name: string;
  category: string;
  status: string;
  buildingCode: string;
  buildingName: string;
  roomNumber: string | null;
  purchaseDate: string | null;
  cost: number;
}

/** Mirrors dto.report.AssetAssignmentRow. */
export interface AssetAssignmentRow {
  assignmentId: number;
  assetCode: string;
  assetName: string;
  category: string;
  employeeCode: string;
  employeeName: string;
  departmentName: string;
  buildingCode: string;
  assignedDate: string;
  returnDate: string | null;
  status: string;
  daysHeld: number;
}

/** Mirrors dto.report.MaintenanceRequestReportRow. */
export interface MaintenanceRequestReportRow {
  requestId: number;
  requestNo: string;
  title: string;
  buildingCode: string;
  roomNumber: string | null;
  assetCode: string | null;
  assetCategory: string | null;
  priority: string;
  status: string;
  requestedByName: string;
  createdAt: string;
  resolvedAt: string | null;
  woNumber: string | null;
}

/** Mirrors dto.report.WorkOrderReportRow. */
export interface WorkOrderReportRow {
  workOrderId: number;
  woNumber: string;
  requestNo: string;
  requestTitle: string;
  buildingCode: string;
  assetCode: string | null;
  technicianName: string;
  priority: string;
  status: string;
  scheduledDate: string | null;
  completionDate: string | null;
  cost: number | null;
  createdAt: string;
}

/** Mirrors dto.report.BuildingSummaryRow. */
export interface BuildingSummaryRow {
  buildingId: number;
  buildingCode: string;
  buildingName: string;
  floors: number;
  rooms: number;
  capacity: number;
  assets: number;
  availableAssets: number;
  assignedAssets: number;
  assetsUnderMaintenance: number;
  assetValue: number;
  openRequests: number;
  activeWorkOrders: number;
}
