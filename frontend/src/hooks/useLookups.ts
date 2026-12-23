import { assetApi } from '../api/assets';
import { buildingApi } from '../api/buildings';
import { departmentApi } from '../api/departments';
import { employeeApi } from '../api/employees';
import { floorApi } from '../api/floors';
import { maintenanceRequestApi } from '../api/maintenanceRequests';
import { roomApi } from '../api/rooms';
import type { Option } from '../types/common';
import { useLoad } from './useLoad';

/**
 * Dropdown data comes from the list endpoints. The backend caps a page at 100 rows, so a dropdown
 * shows at most 100 entries (buildings, or floors / rooms of one building).
 */
const LOOKUP_SIZE = 100;

export function useBuildingOptions() {
  const result = useLoad<Option[]>(
    () =>
      buildingApi
        .list({ page: 0, size: LOOKUP_SIZE, sort: ['name,asc'] })
        .then((page) => page.content.map((b) => ({ value: String(b.buildingId), label: `${b.buildingCode} - ${b.name}` }))),
    [],
  );
  return { options: result.data ?? [], loading: result.loading, error: result.error };
}

export function useDepartmentOptions() {
  const result = useLoad<Option[]>(
    () =>
      departmentApi
        .list({ page: 0, size: LOOKUP_SIZE, sort: ['name,asc'] })
        .then((page) => page.content.map((d) => ({ value: String(d.departmentId), label: `${d.deptCode} - ${d.name}` }))),
    [],
  );
  return { options: result.data ?? [], loading: result.loading, error: result.error };
}

/** Employees for a dropdown. Pass 'ACTIVE' to list only active employees (needed when assigning assets). */
export function useEmployeeOptions(status = '') {
  const result = useLoad<Option[]>(
    () =>
      employeeApi
        .list({ page: 0, size: LOOKUP_SIZE, status, sort: ['fullName,asc'] })
        .then((page) => page.content.map((e) => ({ value: String(e.employeeId), label: `${e.employeeCode} - ${e.fullName}` }))),
    [status],
  );
  return { options: result.data ?? [], loading: result.loading, error: result.error };
}

/** Assets for a dropdown. Pass 'AVAILABLE' to list only assets that can be assigned. */
export function useAssetOptions(status = '') {
  const result = useLoad<Option[]>(
    () =>
      assetApi
        .list({ page: 0, size: LOOKUP_SIZE, status, sort: ['assetCode,asc'] })
        .then((page) => page.content.map((a) => ({ value: String(a.assetId), label: `${a.assetCode} - ${a.name}` }))),
    [status],
  );
  return { options: result.data ?? [], loading: result.loading, error: result.error };
}

/** Assets of one building, without retired ones. Empty until a building is chosen. */
export function useBuildingAssetOptions(buildingId: string) {
  const result = useLoad<Option[]>(
    () =>
      buildingId
        ? assetApi
            .list({ page: 0, size: LOOKUP_SIZE, buildingId, sort: ['assetCode,asc'] })
            .then((page) =>
              page.content
                .filter((a) => a.status !== 'RETIRED')
                .map((a) => ({ value: String(a.assetId), label: `${a.assetCode} - ${a.name}` })),
            )
        : Promise.resolve([]),
    [buildingId],
  );
  return { options: result.data ?? [], loading: result.loading, error: result.error };
}

/** OPEN maintenance requests: the ones a work order can still be created for. */
export function useOpenRequestOptions() {
  const result = useLoad<Option[]>(
    () =>
      maintenanceRequestApi
        .list({ page: 0, size: LOOKUP_SIZE, status: 'OPEN', sort: ['createdAt,desc'] })
        .then((page) => page.content.map((r) => ({ value: String(r.requestId), label: `${r.requestNo} - ${r.title}` }))),
    [],
  );
  return { options: result.data ?? [], loading: result.loading, error: result.error };
}

/** Floors of one building. Empty until a building is chosen. */
export function useFloorOptions(buildingId: string) {
  const result = useLoad<Option[]>(
    () =>
      buildingId
        ? floorApi
            .list({ page: 0, size: LOOKUP_SIZE, buildingId, sort: ['floorNumber,asc'] })
            .then((page) => page.content.map((f) => ({ value: String(f.floorId), label: `Floor ${f.floorNumber}` })))
        : Promise.resolve([]),
    [buildingId],
  );
  return { options: result.data ?? [], loading: result.loading, error: result.error };
}

/** Rooms of one building, optionally narrowed to a floor. Empty until a building is chosen. */
export function useRoomOptions(buildingId: string, floorId = '') {
  const result = useLoad<Option[]>(
    () =>
      buildingId
        ? roomApi
            .list({ page: 0, size: LOOKUP_SIZE, buildingId, floorId, sort: ['roomNumber,asc'] })
            .then((page) =>
              page.content.map((r) => ({ value: String(r.roomId), label: `${r.roomNumber} (Floor ${r.floorNumber})` })),
            )
        : Promise.resolve([]),
    [buildingId, floorId],
  );
  return { options: result.data ?? [], loading: result.loading, error: result.error };
}
