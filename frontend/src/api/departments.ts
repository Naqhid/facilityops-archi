import type { Department, DepartmentRequest } from '../types/department';
import { createCrudApi } from './crud';

/** /api/departments */
export const departmentApi = createCrudApi<Department, DepartmentRequest>('/departments');
