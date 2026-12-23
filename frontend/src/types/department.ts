/** Mirrors dto.department.DepartmentResponse. */
export interface Department {
  departmentId: number;
  deptCode: string;
  name: string;
  description: string | null;
  createdAt: string;
  updatedAt: string;
}

/** Mirrors dto.department.DepartmentRequest. */
export interface DepartmentRequest {
  deptCode: string;
  name: string;
  description?: string;
}
