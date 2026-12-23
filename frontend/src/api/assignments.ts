import type { Assignment, AssignAssetRequest, ReturnAssetRequest } from '../types/assignment';
import client from './client';
import { createCrudApi } from './crud';

const base = createCrudApi<Assignment, AssignAssetRequest>('/assignments');

/**
 * /api/assignments. History is preserved, so there is no update or delete.
 * The list accepts the filters `employeeId`, `assetId`, `status` (ACTIVE or RETURNED) and `q`.
 */
export const assignmentApi = {
  list: base.list,
  get: base.get,

  /** POST /api/assignments (calls the ASSIGN_ASSET procedure) */
  assign: base.create,

  /** POST /api/assignments/{id}/return (calls the RETURN_ASSET procedure) */
  returnAsset: (id: number, body: ReturnAssetRequest = {}): Promise<Assignment> =>
    client.post<Assignment>(`/assignments/${id}/return`, body).then((res) => res.data),
};
