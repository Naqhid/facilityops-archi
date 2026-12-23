import type { AssetStatus } from '../types/asset';
import { assetApi } from './assets';
import { buildingApi } from './buildings';
import { departmentApi } from './departments';
import { floorApi } from './floors';
import { roomApi } from './rooms';

export interface DashboardSummary {
  departments: number;
  buildings: number;
  floors: number;
  rooms: number;
  assets: number;
  assetsByStatus: Record<AssetStatus, number>;
}

const ASSET_STATUSES: AssetStatus[] = ['AVAILABLE', 'ASSIGNED', 'UNDER_MAINTENANCE', 'RETIRED'];

/** A page of size 1 is enough: the response carries `totalElements`. */
const count = (promise: Promise<{ totalElements: number }>): Promise<number> =>
  promise.then((page) => page.totalElements);

/**
 * There is no dashboard endpoint yet (planned for the reports phase), so the summary is built
 * from the existing list endpoints. Maintenance requests and work orders are not available yet.
 */
export async function fetchDashboardSummary(): Promise<DashboardSummary> {
  const one = { page: 0, size: 1 };
  const [departments, buildings, floors, rooms, assets, ...statusCounts] = await Promise.all([
    count(departmentApi.list(one)),
    count(buildingApi.list(one)),
    count(floorApi.list(one)),
    count(roomApi.list(one)),
    count(assetApi.list(one)),
    ...ASSET_STATUSES.map((status) => count(assetApi.list({ ...one, status }))),
  ]);

  const assetsByStatus = {} as Record<AssetStatus, number>;
  ASSET_STATUSES.forEach((status, index) => {
    assetsByStatus[status] = statusCounts[index];
  });

  return { departments, buildings, floors, rooms, assets, assetsByStatus };
}
