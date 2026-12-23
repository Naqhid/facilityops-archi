export type Priority = 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
export type RequestStatus = 'OPEN' | 'IN_PROGRESS' | 'RESOLVED' | 'CLOSED';

/**
 * Mirrors dto.maintenance.MaintenanceRequestResponse.
 * The room and asset fields are null when the request has no room or asset.
 */
export interface MaintenanceRequest {
  requestId: number;
  requestNo: string;
  title: string;
  description: string | null;
  buildingId: number;
  buildingCode: string;
  buildingName: string;
  roomId: number | null;
  roomNumber: string | null;
  floorNumber: number | null;
  assetId: number | null;
  assetCode: string | null;
  assetName: string | null;
  requestedById: number;
  requestedByCode: string;
  requestedByName: string;
  priority: Priority;
  status: RequestStatus;
  resolvedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

/** Mirrors dto.maintenance.MaintenanceRequestRequest. `priority` defaults to MEDIUM on create. */
export interface MaintenanceRequestRequest {
  title: string;
  description?: string;
  buildingId: number;
  roomId?: number;
  assetId?: number;
  requestedById: number;
  priority?: Priority;
}
