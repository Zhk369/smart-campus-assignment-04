import type { Room } from '@/types';

// Hardcoded "current time" for the prototype — 09:00.
export const CURRENT_TIME_MIN = 9 * 60; // 540

export const rooms: Room[] = [
  {
    id: 'a101',
    name: 'Innovation Studio',
    location: 'Library, 1st Floor',
    capacity: 8,
    equipment: ['Projector', 'Whiteboard'],
    isBlocked: false,
    bookings: [
      { id: 'a101-b1', start: 10 * 60, end: 11 * 60, owner: 'Dr. Patel' },
      { id: 'a101-b2', start: 14 * 60, end: 15 * 60, owner: 'Robotics Club' },
    ],
  },
  {
    id: 'b220',
    name: 'Collaboration Hub',
    location: 'Science Block, 2nd Floor',
    capacity: 12,
    equipment: ['Projector', 'Whiteboard', 'Video Conferencing'],
    isBlocked: false,
    bookings: [
      { id: 'b220-b1', start: 13 * 60, end: 13 * 60 + 30, owner: 'Study Group 4' },
    ],
  },
  {
    id: 'c305',
    name: 'Discovery Auditorium',
    location: 'Engineering Wing, 3rd Floor',
    capacity: 20,
    equipment: ['Projector', 'Microphone', 'Whiteboard'],
    isBlocked: true,
    bookings: [],
  },
  {
    id: 'd110',
    name: 'Quiet Study Room',
    location: 'Admin Building, Ground Floor',
    capacity: 6,
    equipment: ['Whiteboard'],
    isBlocked: false,
    bookings: [
      { id: 'd110-b1', start: 9 * 60, end: 9 * 60 + 45, owner: 'Front Desk' },
    ],
  },
];
