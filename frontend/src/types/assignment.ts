export type AssignmentStatus = 'ACTIVE' | 'RETURNED';

/** Mirrors dto.assignment.AssignmentResponse. returnDate is null while the assignment is ACTIVE. Dates are yyyy-MM-dd. */
export interface Assignment {
  assignmentId: number;
  assetId: number;
  assetCode: string;
  assetName: string;
  employeeId: number;
  employeeCode: string;
  employeeName: string;
  assignedDate: string;
  returnDate: string | null;
  status: AssignmentStatus;
  notes: string | null;
  createdAt: string;
  updatedAt: string;
}

/** Mirrors dto.assignment.AssignAssetRequest. assignedDate defaults to today on the server. */
export interface AssignAssetRequest {
  assetId: number;
  employeeId: number;
  assignedDate?: string;
  notes?: string;
}

/** Mirrors dto.assignment.ReturnAssetRequest. returnDate defaults to today on the server. */
export interface ReturnAssetRequest {
  returnDate?: string;
}
