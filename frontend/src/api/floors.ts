import type { Floor, FloorRequest } from '../types/floor';
import { createCrudApi } from './crud';

/** /api/floors. The list accepts the filter `buildingId`. */
export const floorApi = createCrudApi<Floor, FloorRequest>('/floors');
