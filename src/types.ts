export interface Booking {
  id: string;
  start: number; // minutes from 00:00
  end: number; // minutes from 00:00
  owner: string;
}

export interface Room {
  id: string;
  name: string;
  location: string;
  capacity: number;
  equipment: string[];
  isBlocked: boolean;
  bookings: Booking[];
}

export type Verdict = 'available' | 'unavailable';

export interface CheckResult {
  verdict: Verdict;
  reasons: string[];
  overlaps: Booking[];
}
