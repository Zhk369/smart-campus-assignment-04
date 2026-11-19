import type { Booking, CheckResult, Room } from '@/types';
import { minutesToLabel } from '@/lib/time';

export interface CheckRequest {
  start: number;
  end: number;
  room: Room;
  currentTime: number;
}

/**
 * Evaluate a candidate booking interval against the acceptance criteria.
 * AC1: 0 <= start < end <= 1440 and start after current time.
 * AC2: duration <= 120 minutes.
 * AC3: room must not be blocked.
 * AC4: no overlap with existing bookings (touching endpoints allowed).
 * AC5: returns a verdict without mutating the provided bookings.
 */
export function checkAvailability(req: CheckRequest): CheckResult {
  const { start, end, room, currentTime } = req;
  const reasons: string[] = [];

  // AC1 — interval validity
  if (start < 0 || end > 1440 || start >= end) {
    reasons.push('Start must be earlier than end, and both within 00:00–24:00.');
  }
  if (start <= currentTime) {
    reasons.push(
      `Start time must be after the current time (${minutesToLabel(currentTime)}).`,
    );
  }

  // AC2 — max duration
  if (end - start > 120) {
    reasons.push('Bookings cannot be longer than 120 minutes.');
  }

  // AC3 — blocked room
  if (room.isBlocked) {
    reasons.push(`${room.name} is currently blocked and unavailable.`);
  }

  // AC4 — overlap (touching endpoints allowed: [a,b) vs [c,d) overlap iff a<d && c<b)
  const overlaps = findOverlappingBookings(start, end, room.bookings);
  for (const b of overlaps) {
    reasons.push(
      `Overlaps existing booking (${minutesToLabel(b.start)}–${minutesToLabel(b.end)}, ${b.owner}).`,
    );
  }

  return {
    verdict: reasons.length === 0 ? 'available' : 'unavailable',
    reasons,
    overlaps,
  };
}

export function findOverlappingBookings(
  start: number,
  end: number,
  roomBookings: Booking[],
): Booking[] {
  return roomBookings.filter((b) => start < b.end && b.start < end);
}

/** Overlap test without duration/current-time constraints — used by the timeline. */
export function isBlocked(
  start: number,
  end: number,
  roomBookings: Booking[],
): boolean {
  return findOverlappingBookings(start, end, roomBookings).length > 0;
}
