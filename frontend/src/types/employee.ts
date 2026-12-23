export type EmployeeStatus = 'ACTIVE' | 'INACTIVE';

/**
 * Mirrors dto.employee.EmployeeResponse.
 * The database stores one full name (EMPLOYEES.FULL_NAME); there are no separate first / last name fields.
 */
export interface Employee {
  employeeId: number;
  employeeCode: string;
  fullName: string;
  email: string;
  phone: string | null;
  departmentId: number;
  departmentCode: string;
  departmentName: string;
  designation: string;
  status: EmployeeStatus;
  createdAt: string;
  updatedAt: string;
}

/** Mirrors dto.employee.EmployeeRequest. `status` defaults to ACTIVE on create; omitted on update keeps it. */
export interface EmployeeRequest {
  employeeCode: string;
  fullName: string;
  email: string;
  phone?: string;
  departmentId: number;
  designation: string;
  status?: EmployeeStatus;
}
