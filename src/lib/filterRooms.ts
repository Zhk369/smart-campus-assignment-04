import type { Room } from '@/types';

export interface RoomFilters {
  capacity: number | null;
  equipment: string[];
}

export function filterRooms(rooms: Room[], filters: RoomFilters): Room[] {
  return rooms.filter(
    (room) =>
      !room.isBlocked &&
      (filters.capacity == null || room.capacity >= filters.capacity) &&
      filters.equipment.every((item) => room.equipment.includes(item)),
  );
}
