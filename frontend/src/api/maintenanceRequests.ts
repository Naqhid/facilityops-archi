import type { MaintenanceRequest, MaintenanceRequestRequest } from '../types/maintenance';
import client from './client';
import { createCrudApi } from './crud';

const base = createCrudApi<MaintenanceRequest, MaintenanceRequestRequest>('/maintenance-requests');

/**
 * /api/maintenance-requests. History is preserved, so there is no delete.
 * The list accepts the filters `buildingId`, `roomId`, `assetId`, `priority`, `status` and `q`.
 */
export const maintenanceRequestApi = {
  list: base.list,
  get: base.get,
  create: base.create,
  update: base.update,

  /** POST /api/maintenance-requests/{id}/close (OPEN or RESOLVED requests only) */
  close: (id: number): Promise<MaintenanceRequest> =>
    client.post<MaintenanceRequest>(`/maintenance-requests/${id}/close`).then((res) => res.data),
};
