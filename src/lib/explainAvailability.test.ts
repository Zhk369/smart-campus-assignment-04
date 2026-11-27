import { describe, expect, it } from 'vitest';
import { explainAvailability } from '@/lib/explainAvailability';

const validInput = {
  roomLabel: 'Innovation Studio',
  startTime: '10:00',
  endTime: '11:00',
  isAvailable: false,
  reasonCode: 'overlap',
};

describe('explainAvailability', () => {
  it('explains an available result using only the availability status', () => {
    const result = explainAvailability({
      ...validInput,
      isAvailable: true,
      reasonCode: 'available',
    });

    expect(result).toEqual({
      explanation: 'The room is available for the requested interval.',
      isFallback: false,
      source: 'mock-llm',
    });
  });

  it.each([
    ['overlap', 'overlaps an existing booking'],
    ['blocked-room', 'currently blocked'],
    ['invalid-time', 'requested time is invalid'],
    ['past-time', 'not after the current time'],
    ['duration-limit', 'duration exceeds the allowed limit'],
  ])('explains the unavailable %s reason', (reasonCode, phrase) => {
    const result = explainAvailability({ ...validInput, reasonCode });
    expect(result.explanation).toContain(phrase);
    expect(result.isFallback).toBe(false);
  });

  it('rejects empty and malformed required input', () => {
    expect(() =>
      explainAvailability({ ...validInput, roomLabel: '   ' }),
    ).toThrow(TypeError);
    expect(() =>
      // @ts-expect-error exercise runtime validation for a missing field
      explainAvailability({ ...validInput, startTime: undefined }),
    ).toThrow(TypeError);
    expect(() =>
      explainAvailability({ ...validInput, startTime: '9am' }),
    ).toThrow(TypeError);
  });

  it('rejects room labels and notes longer than 120 characters', () => {
    expect(() =>
      explainAvailability({ ...validInput, roomLabel: 'R'.repeat(121) }),
    ).toThrow(TypeError);
    expect(() =>
      explainAvailability({ ...validInput, note: 'N'.repeat(121) }),
    ).toThrow(TypeError);
  });

  it.each(['timeout', 'api-error', 'unavailable-key'] as const)(
    'returns a safe deterministic fallback for %s',
    (simulateError) => {
      const result = explainAvailability({ ...validInput, simulateError });
      expect(result).toEqual({
        explanation:
          'The room is marked unavailable for this requested interval. The explanation adapter could not complete its response.',
        isFallback: true,
        source: 'fallback',
      });
    },
  );

  it('keeps generated explanations within output constraints', () => {
    const result = explainAvailability(validInput);
    expect(result.explanation.trim()).not.toBe('');
    expect(result.explanation.length).toBeLessThanOrEqual(280);
    expect(result.explanation.match(/[^.!?]+[.!?]+/g)).toHaveLength(1);
  });
});
