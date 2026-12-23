/** Mirrors dto.building.BuildingResponse. */
export interface Building {
  buildingId: number;
  buildingCode: string;
  name: string;
  address: string;
  description: string | null;
  createdAt: string;
  updatedAt: string;
}

/** Mirrors dto.building.BuildingRequest. */
export interface BuildingRequest {
  buildingCode: string;
  name: string;
  address: string;
  description?: string;
}
