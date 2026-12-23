export type AssetCategory =
  | 'IT_EQUIPMENT'
  | 'FURNITURE'
  | 'HVAC'
  | 'ELECTRICAL'
  | 'PLUMBING'
  | 'VEHICLE'
  | 'SAFETY'
  | 'OTHER';

export type AssetStatus = 'AVAILABLE' | 'ASSIGNED' | 'UNDER_MAINTENANCE' | 'RETIRED';

/** Mirrors dto.asset.AssetResponse. roomId, roomNumber and floorNumber are null for building-level assets. */
export interface Asset {
  assetId: number;
  assetCode: string;
  name: string;
  category: AssetCategory;
  description: string | null;
  purchaseDate: string | null; // yyyy-MM-dd
  cost: number;
  status: AssetStatus;
  buildingId: number;
  buildingCode: string;
  buildingName: string;
  roomId: number | null;
  roomNumber: string | null;
  floorNumber: number | null;
  createdAt: string;
  updatedAt: string;
}

/** Mirrors dto.asset.AssetCreateRequest. New assets are always AVAILABLE. */
export interface AssetCreateRequest {
  assetCode: string;
  name: string;
  category: AssetCategory;
  description?: string;
  purchaseDate?: string;
  cost: number;
  buildingId: number;
  roomId?: number;
}

/** Mirrors dto.asset.AssetUpdateRequest. Only AVAILABLE and RETIRED can be set by hand. */
export interface AssetUpdateRequest extends AssetCreateRequest {
  status?: AssetStatus;
}
