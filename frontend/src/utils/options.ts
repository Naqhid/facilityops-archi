import type { AssetCategory, AssetStatus } from '../types/asset';
import type { AssignmentStatus } from '../types/assignment';
import type { BadgeTone, Option } from '../types/common';
import type { EmployeeStatus } from '../types/employee';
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
