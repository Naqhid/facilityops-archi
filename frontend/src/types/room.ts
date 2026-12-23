export type RoomType = 'OFFICE' | 'MEETING' | 'LAB' | 'STORAGE' | 'SERVER' | 'OTHER';
export type RoomStatus = 'AVAILABLE' | 'OCCUPIED' | 'MAINTENANCE' | 'UNAVAILABLE';

/** Mirrors dto.room.RoomResponse. */
export interface Room {
  roomId: number;
  floorId: number;
  floorNumber: number;
  buildingId: number;
  buildingCode: string;
  buildingName: string;
  roomNumber: string;
  roomType: RoomType;
  capacity: number;
  status: RoomStatus;
  createdAt: string;
  updatedAt: string;
}

/** Mirrors dto.room.RoomRequest. `status` defaults to AVAILABLE on the server when omitted. */
export interface RoomRequest {
  floorId: number;
  roomNumber: string;
  roomType: RoomType;
  capacity: number;
  status?: RoomStatus;
}
