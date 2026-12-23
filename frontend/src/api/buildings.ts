import type { Building, BuildingRequest } from '../types/building';
import { createCrudApi } from './crud';

/** /api/buildings */
export const buildingApi = createCrudApi<Building, BuildingRequest>('/buildings');
