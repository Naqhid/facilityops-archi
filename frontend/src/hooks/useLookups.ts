import { buildingApi } from '../api/buildings';
import { floorApi } from '../api/floors';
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
