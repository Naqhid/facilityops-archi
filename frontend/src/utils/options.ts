import type { AssetCategory, AssetStatus } from '../types/asset';
import type { AssignmentStatus } from '../types/assignment';
import type { BadgeTone, Option } from '../types/common';
import type { EmployeeStatus } from '../types/employee';
import type { Priority, RequestStatus } from '../types/maintenance';
import type { WorkOrderStatus } from '../types/workOrder';
import type { RoomStatus, RoomType } from '../types/room';

/** Dropdown values must match the enums in the backend (and the Oracle check constraints). */
export const ROOM_TYPES: Option[] = [
  { value: 'OFFICE', label: 'Office' },
  { value: 'MEETING', label: 'Meeting room' },
  { value: 'LAB', label: 'Laboratory' },
  { value: 'STORAGE', label: 'Storage' },
  { value: 'SERVER', label: 'Server room' },
  { value: 'OTHER', label: 'Other' },
];

export const ROOM_STATUSES: Option[] = [
  { value: 'AVAILABLE', label: 'Available' },
  { value: 'OCCUPIED', label: 'Occupied' },
  { value: 'MAINTENANCE', label: 'Maintenance' },
  { value: 'UNAVAILABLE', label: 'Unavailable' },
];

export const ASSET_CATEGORIES: Option[] = [
  { value: 'IT_EQUIPMENT', label: 'IT equipment' },
  { value: 'FURNITURE', label: 'Furniture' },
  { value: 'HVAC', label: 'HVAC' },
  { value: 'ELECTRICAL', label: 'Electrical' },
  { value: 'PLUMBING', label: 'Plumbing' },
  { value: 'VEHICLE', label: 'Vehicle' },
  { value: 'SAFETY', label: 'Safety' },
  { value: 'OTHER', label: 'Other' },
];

export const ASSET_STATUSES: Option[] = [
  { value: 'AVAILABLE', label: 'Available' },
  { value: 'ASSIGNED', label: 'Assigned' },
  { value: 'UNDER_MAINTENANCE', label: 'Under maintenance' },
  { value: 'RETIRED', label: 'Retired' },
];

export const EMPLOYEE_STATUSES: Option[] = [
  { value: 'ACTIVE', label: 'Active' },
  { value: 'INACTIVE', label: 'Inactive' },
];

export const ASSIGNMENT_STATUSES: Option[] = [
  { value: 'ACTIVE', label: 'Active' },
  { value: 'RETURNED', label: 'Returned' },
];

export const PRIORITIES: Option[] = [
  { value: 'LOW', label: 'Low' },
  { value: 'MEDIUM', label: 'Medium' },
  { value: 'HIGH', label: 'High' },
  { value: 'CRITICAL', label: 'Critical' },
];

export const REQUEST_STATUSES: Option[] = [
  { value: 'OPEN', label: 'Open' },
  { value: 'IN_PROGRESS', label: 'In progress' },
  { value: 'RESOLVED', label: 'Resolved' },
  { value: 'CLOSED', label: 'Closed' },
];

/** CANCELLED exists in the database but nothing sets it yet, so it is not offered as a filter. */
export const WORK_ORDER_STATUSES: Option[] = [
  { value: 'PENDING', label: 'Pending' },
  { value: 'IN_PROGRESS', label: 'In progress' },
  { value: 'COMPLETED', label: 'Completed' },
];

export function labelOf(options: Option[], value: string): string {
  return options.find((option) => option.value === value)?.label ?? value;
}

export const ROOM_STATUS_TONE: Record<RoomStatus, BadgeTone> = {
  AVAILABLE: 'green',
  OCCUPIED: 'blue',
  MAINTENANCE: 'amber',
  UNAVAILABLE: 'red',
};

export const ASSET_STATUS_TONE: Record<AssetStatus, BadgeTone> = {
  AVAILABLE: 'green',
  ASSIGNED: 'blue',
  UNDER_MAINTENANCE: 'amber',
  RETIRED: 'slate',
};

export const PRIORITY_TONE: Record<Priority, BadgeTone> = {
  LOW: 'slate',
  MEDIUM: 'blue',
  HIGH: 'amber',
  CRITICAL: 'red',
};

export const REQUEST_STATUS_TONE: Record<RequestStatus, BadgeTone> = {
  OPEN: 'blue',
  IN_PROGRESS: 'amber',
  RESOLVED: 'green',
  CLOSED: 'slate',
};

export const WORK_ORDER_STATUS_TONE: Record<WorkOrderStatus, BadgeTone> = {
  PENDING: 'amber',
  IN_PROGRESS: 'blue',
  COMPLETED: 'green',
  CANCELLED: 'red',
};

export const priorityLabel = (value: Priority): string => labelOf(PRIORITIES, value);
export const requestStatusLabel = (value: RequestStatus): string => labelOf(REQUEST_STATUSES, value);
export const workOrderStatusLabel = (value: WorkOrderStatus): string =>
  value === 'CANCELLED' ? 'Cancelled' : labelOf(WORK_ORDER_STATUSES, value);

export const EMPLOYEE_STATUS_TONE: Record<EmployeeStatus, BadgeTone> = {
  ACTIVE: 'green',
  INACTIVE: 'slate',
};

export const ASSIGNMENT_STATUS_TONE: Record<AssignmentStatus, BadgeTone> = {
  ACTIVE: 'green',
  RETURNED: 'slate',
};

export const employeeStatusLabel = (value: EmployeeStatus): string => labelOf(EMPLOYEE_STATUSES, value);
export const assignmentStatusLabel = (value: AssignmentStatus): string => labelOf(ASSIGNMENT_STATUSES, value);

export const roomTypeLabel = (value: RoomType): string => labelOf(ROOM_TYPES, value);
export const roomStatusLabel = (value: RoomStatus): string => labelOf(ROOM_STATUSES, value);
export const assetCategoryLabel = (value: AssetCategory): string => labelOf(ASSET_CATEGORIES, value);
export const assetStatusLabel = (value: AssetStatus): string => labelOf(ASSET_STATUSES, value);
