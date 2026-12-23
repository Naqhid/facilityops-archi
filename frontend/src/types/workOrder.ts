import type { Priority, RequestStatus } from './maintenance';

export type WorkOrderStatus = 'PENDING' | 'IN_PROGRESS' | 'COMPLETED' | 'CANCELLED';

/**
 * Mirrors dto.workorder.WorkOrderResponse. The request* fields describe the maintenance request.
 * completionDate and cost are null until the work order is completed (cost is the actual cost;
 * the database has no estimated cost). Dates are yyyy-MM-dd.
 */
export interface WorkOrder {
  workOrderId: number;
  woNumber: string;
  requestId: number;
  requestNo: string;
  requestTitle: string;
  requestPriority: Priority;
  requestStatus: RequestStatus;
  buildingCode: string;
  buildingName: string;
  roomNumber: string | null;
  assetId: number | null;
  assetCode: string | null;
  assetName: string | null;
  assignedToId: number;
  technicianCode: string;
  technicianName: string;
  workDescription: string;
  status: WorkOrderStatus;
  scheduledDate: string | null;
  completionDate: string | null;
  cost: number | null;
  createdAt: string;
  updatedAt: string;
}

/** Mirrors dto.workorder.WorkOrderCreateRequest. */
export interface WorkOrderCreateRequest {
  requestId: number;
  assignedToId: number;
  workDescription: string;
  scheduledDate?: string;
}

/** Mirrors dto.workorder.WorkOrderUpdateRequest. */
export interface WorkOrderUpdateRequest {
  assignedToId: number;
  workDescription: string;
  scheduledDate?: string;
}

/** Mirrors dto.workorder.WorkOrderCompleteRequest. */
export interface WorkOrderCompleteRequest {
  cost: number;
}
