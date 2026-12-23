/** Mirrors dto.floor.FloorResponse. */
export interface Floor {
  floorId: number;
  buildingId: number;
  buildingCode: string;
  buildingName: string;
  floorNumber: number;
  description: string | null;
  createdAt: string;
  updatedAt: string;
}

/** Mirrors dto.floor.FloorRequest. */
export interface FloorRequest {
  buildingId: number;
  floorNumber: number;
  description?: string;
}
