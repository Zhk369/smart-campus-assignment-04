import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import App from '@/App';
import { checkAvailability } from '@/lib/checkAvailability';
import { filterRooms } from '@/lib/filterRooms';
import type { Room } from '@/types';

afterEach(cleanup);

const makeRoom = (overrides: Partial<Room> = {}): Room => ({
  id: 'room-1',
  name: 'Test Room',
  location: 'Test Building',
  capacity: 10,
  equipment: ['Projector', 'Whiteboard'],
  isBlocked: false,
  bookings: [],
  ...overrides,
});

describe('checkAvailability', () => {
  it('AC1: accepts a valid interval ending at midnight', () => {
    const result = checkAvailability({
      start: 23 * 60,
      end: 24 * 60,
      room: makeRoom(),
      currentTime: 9 * 60,
    });

    expect(result.verdict).toBe('available');
  });

  it.each([
    [-1, 600],
    [600, 1441],
    [600, 600],
    [700, 600],
  ])('AC1: rejects an invalid interval [%i, %i)', (start, end) => {
    const result = checkAvailability({
      start,
      end,
      room: makeRoom(),
      currentTime: 540,
    });

    expect(result.verdict).toBe('unavailable');
    expect(result.reasons).toContain(
      'Start must be earlier than end, and both within 00:00–24:00.',
    );
  });

  it('AC1: requires the start time to be after the current time', () => {
    const result = checkAvailability({
      start: 540,
      end: 600,
      room: makeRoom(),
      currentTime: 540,
    });

    expect(result.verdict).toBe('unavailable');
    expect(result.reasons).toContain(
      'Start time must be after the current time (09:00).',
    );
  });

  it('AC1: reports the actual non-09:00 current time in the past-time error', () => {
    const result = checkAvailability({
      start: 480,
      end: 540,
      room: makeRoom(),
      currentTime: 8 * 60 + 15,
    });

    expect(result.verdict).toBe('unavailable');
    expect(result.reasons).toContain(
      'Start time must be after the current time (08:15).',
    );
  });

  it('AC1: rejects a request that starts before the current time', () => {
    const result = checkAvailability({
      start: 539,
      end: 600,
      room: makeRoom(),
      currentTime: 540,
    });

    expect(result.verdict).toBe('unavailable');
    expect(result.reasons).toContain(
      'Start time must be after the current time (09:00).',
    );
  });

  it('AC2: allows a booking that is exactly 120 minutes long', () => {
    const result = checkAvailability({
      start: 600,
      end: 720,
      room: makeRoom(),
      currentTime: 540,
    });

    expect(result.verdict).toBe('available');
  });

  it('AC2: rejects a booking longer than 120 minutes', () => {
    const result = checkAvailability({
      start: 600,
      end: 721,
      room: makeRoom(),
      currentTime: 540,
    });

    expect(result.verdict).toBe('unavailable');
    expect(result.reasons).toContain(
      'Bookings cannot be longer than 120 minutes.',
    );
  });

  it('AC3: rejects a blocked room', () => {
    const result = checkAvailability({
      start: 600,
      end: 660,
      room: makeRoom({ isBlocked: true }),
      currentTime: 540,
    });

    expect(result.verdict).toBe('unavailable');
    expect(result.reasons).toContain(
      'Test Room is currently blocked and unavailable.',
    );
  });

  it('AC4: allows an interval that touches an existing booking at its start', () => {
    const room = makeRoom({
      bookings: [{ id: 'booking-1', start: 600, end: 660, owner: 'Existing' }],
    });

    const result = checkAvailability({
      start: 550,
      end: 600,
      room,
      currentTime: 540,
    });

    expect(result.verdict).toBe('available');
    expect(result.overlaps).toHaveLength(0);
  });

  it('AC4: allows an interval that touches an existing booking at its end', () => {
    const room = makeRoom({
      bookings: [{ id: 'booking-1', start: 600, end: 660, owner: 'Existing' }],
    });

    const result = checkAvailability({
      start: 660,
      end: 720,
      room,
      currentTime: 540,
    });

    expect(result.verdict).toBe('available');
    expect(result.overlaps).toHaveLength(0);
  });

  it('AC4: rejects overlapping bookings and reports the overlap', () => {
    const booking = {
      id: 'booking-1',
      start: 600,
      end: 660,
      owner: 'Existing',
    };
    const result = checkAvailability({
      start: 630,
      end: 690,
      room: makeRoom({ bookings: [booking] }),
      currentTime: 540,
    });

    expect(result.verdict).toBe('unavailable');
    expect(result.overlaps).toEqual([booking]);
    expect(result.reasons).toContain(
      'Overlaps existing booking (10:00–11:00, Existing).',
    );
  });

  it('AC5: does not mutate the room bookings when checking availability', () => {
    const bookings = [
      { id: 'booking-1', start: 600, end: 660, owner: 'Existing' },
    ];
    const bookingsBefore = bookings.map((booking) => ({ ...booking }));
    const room = makeRoom({ bookings });

    checkAvailability({
      start: 630,
      end: 690,
      room,
      currentTime: 540,
    });

    expect(room.bookings).toEqual(bookingsBefore);
    expect(room.bookings).toBe(bookings);
  });
});

describe('filterRooms', () => {
  const rooms = [
    makeRoom({ id: 'small', name: 'Small Room', capacity: 6 }),
    makeRoom({
      id: 'large',
      name: 'Large Room',
      capacity: 12,
      equipment: ['Projector', 'Whiteboard', 'Video Conferencing'],
    }),
    makeRoom({
      id: 'blocked',
      name: 'Blocked Room',
      capacity: 20,
      isBlocked: true,
    }),
  ];

  it('F1: returns only rooms meeting the requested capacity', () => {
    const result = filterRooms(rooms, { capacity: 10, equipment: [] });

    expect(result.map((room) => room.id)).toEqual(['large']);
  });

  it('F2: returns only rooms containing all requested equipment', () => {
    const result = filterRooms(rooms, {
      capacity: null,
      equipment: ['Projector', 'Video Conferencing'],
    });

    expect(result.map((room) => room.id)).toEqual(['large']);
  });

  it('F3: excludes blocked rooms even when they match other filters', () => {
    const result = filterRooms(rooms, { capacity: 1, equipment: [] });

    expect(result.map((room) => room.id)).toEqual(['small', 'large']);
  });
});

describe('room filter UI integration', () => {
  it('updates the visible room list when the capacity filter changes', () => {
    render(<App />);

    expect(screen.getByRole('button', { name: /Innovation Studio/i })).toBeTruthy();
    expect(screen.getByRole('button', { name: /Collaboration Hub/i })).toBeTruthy();

    fireEvent.change(screen.getByLabelText('Attendees'), {
      target: { value: '10' },
    });

    expect(screen.queryByRole('button', { name: /Innovation Studio/i })).toBeNull();
    expect(screen.getByRole('button', { name: /Collaboration Hub/i })).toBeTruthy();
    expect(screen.queryByRole('button', { name: /Quiet Study Room/i })).toBeNull();
  });

  it('shows an empty state when no rooms match the capacity filter', () => {
    render(<App />);

    fireEvent.change(screen.getByLabelText('Attendees'), {
      target: { value: '99' },
    });

    expect(screen.getByRole('status').textContent).toContain(
      'No rooms match those filters.',
    );
  });

  it('shows an optional explanation without changing the official availability result', () => {
    render(<App />);

    fireEvent.change(screen.getByLabelText(/Start time/), {
      target: { value: '11:00' },
    });
    fireEvent.change(screen.getByLabelText(/End time/), {
      target: { value: '12:00' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Check availability' }));
    expect(screen.getByText('Available')).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: 'Explain availability' }));

    expect(screen.getByText('Available')).toBeTruthy();
    expect(screen.getByText('AI Explanation (Mock)')).toBeTruthy();
    expect(
      screen.getByText('The room is available for the requested interval.'),
    ).toBeTruthy();
  });

  it('shows an overlap explanation while preserving the unavailable status', () => {
    render(<App />);

    fireEvent.change(screen.getByLabelText(/Start time/), {
      target: { value: '10:30' },
    });
    fireEvent.change(screen.getByLabelText(/End time/), {
      target: { value: '11:30' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Check availability' }));

    expect(screen.getByText('Unavailable')).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: 'Explain availability' }));

    expect(screen.getByText('Unavailable')).toBeTruthy();
    expect(screen.getByText('AI Explanation (Mock)')).toBeTruthy();
    expect(
      screen.getByText(
        'The room is unavailable because the requested interval overlaps an existing booking.',
      ),
    ).toBeTruthy();
  });

  it('disables explanation for empty time input without crashing', () => {
    render(<App />);

    fireEvent.change(screen.getByLabelText(/Start time/), {
      target: { value: '' },
    });
    fireEvent.change(screen.getByLabelText(/End time/), {
      target: { value: '' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Check availability' }));

    expect(screen.getByText('Unavailable')).toBeTruthy();
    expect(
      (screen.getByRole('button', {
        name: 'Explain availability',
      }) as HTMLButtonElement).disabled,
    ).toBe(true);
  });
});