import type { Employee, EmployeeRequest } from '../types/employee';
import { createCrudApi } from './crud';

/** /api/employees. The list accepts the filters `departmentId`, `status` and `q`. */
export const employeeApi = createCrudApi<Employee, EmployeeRequest>('/employees');
