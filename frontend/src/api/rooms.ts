import type { Room, RoomRequest } from '../types/room';
import { createCrudApi } from './crud';

/** /api/rooms. The list accepts the filters `buildingId`, `floorId`, `roomType` and `status`. */
export const roomApi = createCrudApi<Room, RoomRequest>('/rooms');
