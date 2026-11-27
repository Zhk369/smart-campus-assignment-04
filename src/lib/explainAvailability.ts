export type SimulatedExplanationError =
  | 'timeout'
  | 'api-error'
  | 'unavailable-key';

export interface ExplainAvailabilityInput {
  roomLabel: string;
  startTime: string;
  endTime: string;
  isAvailable: boolean;
  reasonCode: string;
  note?: string;
  simulateError?: SimulatedExplanationError;
}

export interface ExplanationOutput {
  explanation: string;
  isFallback: boolean;
  source: 'mock-llm' | 'fallback';
}

const allowedInputKeys = new Set([
  'roomLabel',
  'startTime',
  'endTime',
  'isAvailable',
  'reasonCode',
  'note',
  'simulateError',
]);

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isWellFormedText(value: unknown, maxLength: number): value is string {
  const hasControlCharacters =
    typeof value === 'string' &&
    [...value].some((character) => {
      const code = character.charCodeAt(0);
      return code < 32 || code === 127;
    });
  return (
    typeof value === 'string' &&
    value.trim().length > 0 &&
    value.length <= maxLength &&
    !hasControlCharacters
  );
}

function isValidTime(value: unknown, allowMidnightEnd = false): value is string {
  if (typeof value !== 'string' || !/^\d{2}:\d{2}$/.test(value)) return false;
  const [hours, minutes] = value.split(':').map(Number);
  if (minutes > 59) return false;
  return allowMidnightEnd
    ? (hours < 24 || (hours === 24 && minutes === 0))
    : hours < 24;
}

function validateInput(input: unknown): asserts input is ExplainAvailabilityInput {
  if (!isRecord(input)) {
    throw new TypeError('Explanation input must be an object.');
  }
  if (Object.keys(input).some((key) => !allowedInputKeys.has(key))) {
    throw new TypeError('Explanation input contains an unsupported field.');
  }
  if (!isWellFormedText(input.roomLabel, 120)) {
    throw new TypeError('roomLabel must be a non-empty string of at most 120 characters.');
  }
  if (!isValidTime(input.startTime)) {
    throw new TypeError('startTime must be a valid time in HH:MM format.');
  }
  if (!isValidTime(input.endTime, true)) {
    throw new TypeError('endTime must be a valid time in HH:MM format.');
  }
  if (typeof input.isAvailable !== 'boolean') {
    throw new TypeError('isAvailable must be a boolean.');
  }
  if (
    !isWellFormedText(input.reasonCode, 120) ||
    !/^[a-z][a-z0-9-]*$/.test(input.reasonCode)
  ) {
    throw new TypeError('reasonCode must be a non-empty reason-code identifier.');
  }
  if (
    input.note !== undefined &&
    !isWellFormedText(input.note, 120)
  ) {
    throw new TypeError('note must be a non-empty string of at most 120 characters.');
  }
  if (input.simulateError !== undefined) {
    if (
      typeof input.simulateError !== 'string' ||
      !['timeout', 'api-error', 'unavailable-key'].includes(input.simulateError)
    ) {
      throw new TypeError('simulateError is not a supported failure mode.');
    }
  }
}

function validateOutput(output: ExplanationOutput): ExplanationOutput {
  if (
    typeof output.explanation !== 'string' ||
    typeof output.isFallback !== 'boolean' ||
    !['mock-llm', 'fallback'].includes(output.source)
  ) {
    throw new Error('Generated explanation did not meet output constraints.');
  }
  const sentenceCount = output.explanation
    .trim()
    .split(/[.!?]+/)
    .filter((sentence) => sentence.trim().length > 0).length;
  if (
    output.explanation.trim().length === 0 ||
    output.explanation.length > 280 ||
    sentenceCount > 2
  ) {
    throw new Error('Generated explanation did not meet output constraints.');
  }
  return output;
}

function createFallback(isAvailable: boolean): ExplanationOutput {
  const status = isAvailable ? 'available' : 'unavailable';
  return validateOutput({
    explanation: `The room is marked ${status} for this requested interval. The explanation adapter could not complete its response.`,
    isFallback: true,
    source: 'fallback',
  });
}

function createMockExplanation(
  isAvailable: boolean,
  reasonCode: string,
): ExplanationOutput {
  let explanation: string;
  if (isAvailable) {
    explanation = 'The room is available for the requested interval.';
  } else {
    switch (reasonCode) {
      case 'overlap':
        explanation =
          'The room is unavailable because the requested interval overlaps an existing booking.';
        break;
      case 'blocked-room':
        explanation = 'The room is unavailable because it is currently blocked.';
        break;
      case 'invalid-time':
        explanation = 'The room is unavailable because the requested time is invalid.';
        break;
      case 'past-time':
        explanation =
          'The room is unavailable because the requested start time is not after the current time.';
        break;
      case 'duration-limit':
        explanation =
          'The room is unavailable because the requested duration exceeds the allowed limit.';
        break;
      default:
        explanation = 'The room is unavailable for this request.';
    }
  }
  return validateOutput({
    explanation,
    isFallback: false,
    source: 'mock-llm',
  });
}

/** Mock LLM Adapter: creates a bounded explanation without making availability decisions. */
export function explainAvailability(
  input: ExplainAvailabilityInput,
): ExplanationOutput {
  validateInput(input);

  if (input.simulateError !== undefined) {
    return createFallback(input.isAvailable);
  }

  return createMockExplanation(input.isAvailable, input.reasonCode);
}
