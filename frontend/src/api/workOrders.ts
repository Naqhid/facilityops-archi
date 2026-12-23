import type {
  WorkOrder,
  WorkOrderCompleteRequest,
  WorkOrderCreateRequest,
  WorkOrderUpdateRequest,
} from '../types/workOrder';
import client from './client';
import { createCrudApi } from './crud';

const base = createCrudApi<WorkOrder, WorkOrderCreateRequest, WorkOrderUpdateRequest>('/work-orders');

/**
 * /api/work-orders. History is preserved, so there is no delete.
 * The list accepts the filters `requestId`, `status`, `technicianId` and `q`.
 */
export const workOrderApi = {
  list: base.list,
  get: base.get,

  /** POST /api/work-orders (calls CREATE_WORK_ORDER: the request must be OPEN) */
  create: base.create,

  /** PUT /api/work-orders/{id} (PENDING and IN_PROGRESS only) */
  update: base.update,

  /** POST /api/work-orders/{id}/start (PENDING -> IN_PROGRESS) */
  start: (id: number): Promise<WorkOrder> =>
    client.post<WorkOrder>(`/work-orders/${id}/start`).then((res) => res.data),

  /** POST /api/work-orders/{id}/complete (calls COMPLETE_WORK_ORDER) */
  complete: (id: number, body: WorkOrderCompleteRequest): Promise<WorkOrder> =>
    client.post<WorkOrder>(`/work-orders/${id}/complete`, body).then((res) => res.data),
};
