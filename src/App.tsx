import { useMemo, useState } from 'react';
import { Search, Building2, Clock3, CalendarCheck } from 'lucide-react';
import type { CheckResult } from '@/types';
import { rooms, CURRENT_TIME_MIN } from '@/lib/sampleData';
import { checkAvailability } from '@/lib/checkAvailability';
import { filterRooms } from '@/lib/filterRooms';
import { labelToMinutes, minutesToLabel } from '@/lib/time';
import { explainAvailability } from '@/lib/explainAvailability';
import type { ExplanationOutput } from '@/lib/explainAvailability';
import { RoomCard } from '@/components/RoomCard';
import { RoomFilters } from '@/components/RoomFilters';
import { TimeInput } from '@/components/TimeInput';
import { ResultPanel } from '@/components/ResultPanel';
import { Timeline } from '@/components/Timeline';

function App() {
  const [roomId, setRoomId] = useState(rooms[0].id);
  const [startLabel, setStartLabel] = useState('09:30');
  const [endLabel, setEndLabel] = useState('10:30');
  const [result, setResult] = useState<CheckResult | null>(null);
  const [explanation, setExplanation] = useState<ExplanationOutput | null>(null);
  const [capacity, setCapacity] = useState('');
  const [selectedEquipment, setSelectedEquipment] = useState<string[]>([]);

  const equipmentOptions = useMemo(
    () => [...new Set(rooms.flatMap((room) => room.equipment))].sort(),
    [],
  );
  const filteredRooms = useMemo(
    () =>
      filterRooms(rooms, {
        capacity: capacity === '' ? null : Number(capacity),
        equipment: selectedEquipment,
      }),
    [capacity, selectedEquipment],
  );
  const selectedRoom = useMemo(
    () => filteredRooms.find((room) => room.id === roomId) ?? filteredRooms[0],
    [filteredRooms, roomId],
  );

  const startMin = labelToMinutes(startLabel);
  const endMin = labelToMinutes(endLabel);

  const handleCheck = () => {
    if (!selectedRoom) return;
    if (startMin == null || endMin == null) {
      setResult({
        verdict: 'unavailable',
        reasons: ['Enter valid times in HH:MM format (00:00–23:59).'],
        overlaps: [],
      });
      setExplanation(null);
      return;
    }
    setResult(
      checkAvailability({
        start: startMin,
        end: endMin,
        room: selectedRoom,
        currentTime: CURRENT_TIME_MIN,
      }),
    );
    setExplanation(null);
  };

  const selectRoom = (id: string) => {
    setExplanation(null);
    setRoomId(id);
    if (result && startMin != null && endMin != null) {
      const room = filteredRooms.find((candidate) => candidate.id === id);
      if (room) {
        setResult(
          checkAvailability({
            start: startMin,
            end: endMin,
            room,
            currentTime: CURRENT_TIME_MIN,
          }),
        );
      }
    } else {
      setResult(null);
    }
  };

  const clearResult = () => {
    setResult(null);
    setExplanation(null);
  };

  const explainCurrentResult = () => {
    if (!selectedRoom || !result) return;
    if (!startLabel.trim() || !endLabel.trim()) {
      setExplanation({
        explanation:
          'The room status is unavailable because the requested time is empty or malformed.',
        isFallback: true,
        source: 'fallback',
      });
      return;
    }
    try {
      setExplanation(
        explainAvailability({
          roomLabel: selectedRoom.name,
          startTime: startLabel,
          endTime: endLabel,
          isAvailable: result.verdict === 'available',
          reasonCode: getReasonCode(result),
        }),
      );
    } catch {
      setExplanation({
        explanation: `The room is marked ${result.verdict === 'available' ? 'available' : 'unavailable'} for this requested interval. The explanation adapter could not complete its response.`,
        isFallback: true,
        source: 'fallback',
      });
    }
  };

  // Quick preset buttons
  const presets = [
    { label: '09:30–10:30', s: '09:30', e: '10:30' },
    { label: '11:00–12:00', s: '11:00', e: '12:00' },
    { label: '15:00–16:30', s: '15:00', e: '16:30' },
  ];
  const applyPreset = (s: string, e: string) => {
    setStartLabel(s);
    setEndLabel(e);
    clearResult();
  };

  return (
    <div className="min-h-screen bg-gradient-to-b from-slate-50 to-slate-100">
      {/* Header */}
      <header className="border-b border-slate-200 bg-white/80 backdrop-blur-sm">
        <div className="mx-auto flex max-w-6xl items-center gap-3 px-4 py-4 sm:px-6">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-sky-600 text-white shadow-sm">
            <Building2 className="h-5 w-5" />
          </div>
          <div>
            <h1 className="text-lg font-bold text-slate-800 sm:text-xl">
              Smart Campus Room Availability
            </h1>
            <p className="flex items-center gap-1 text-xs text-slate-500">
              <Clock3 className="h-3 w-3" />
              Current time (demo): {minutesToLabel(CURRENT_TIME_MIN)}
            </p>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 py-6 sm:px-6 sm:py-8">
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
          {/* Left: room selection */}
          <section className="lg:col-span-1">
            <h2 className="mb-3 flex items-center gap-2 text-sm font-semibold uppercase tracking-wide text-slate-500">
              <Building2 className="h-4 w-4" /> Rooms
            </h2>
            <RoomFilters
              capacity={capacity}
              equipmentOptions={equipmentOptions}
              selectedEquipment={selectedEquipment}
              onCapacityChange={(value) => {
                setCapacity(value);
                clearResult();
              }}
              onEquipmentChange={(equipment) => {
                setSelectedEquipment(equipment);
                clearResult();
              }}
            />
            <div className="space-y-3">
              {filteredRooms.map((r) => (
                <RoomCard
                  key={r.id}
                  room={r}
                  selected={r.id === selectedRoom?.id}
                  onSelect={selectRoom}
                />
              ))}
            </div>
            {filteredRooms.length === 0 && (
              <p
                role="status"
                className="rounded-xl border border-dashed border-slate-300 bg-white p-5 text-center text-sm text-slate-500"
              >
                No rooms match those filters. Try lowering the attendee count
                or removing an equipment requirement.
              </p>
            )}
          </section>

          {/* Right: time + result + timeline */}
          <section className="space-y-6 lg:col-span-2">
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <h2 className="mb-4 flex items-center gap-2 text-sm font-semibold uppercase tracking-wide text-slate-500">
                <CalendarCheck className="h-4 w-4" /> Request a time
              </h2>

              <TimeInput
                startLabel={startLabel}
                endLabel={endLabel}
                onStartChange={(v) => {
                  setStartLabel(v);
                  clearResult();
                }}
                onEndChange={(v) => {
                  setEndLabel(v);
                  clearResult();
                }}
                currentTimeMin={CURRENT_TIME_MIN}
              />

              <div className="mt-4 flex flex-wrap items-center gap-2">
                <span className="text-xs text-slate-400">Quick picks:</span>
                {presets.map((p) => (
                  <button
                    key={p.label}
                    type="button"
                    onClick={() => applyPreset(p.s, p.e)}
                    className="rounded-full border border-slate-200 bg-slate-50 px-3 py-1 text-xs text-slate-600 transition hover:border-sky-300 hover:bg-sky-50 hover:text-sky-700"
                  >
                    {p.label}
                  </button>
                ))}
              </div>

              <button
                type="button"
                onClick={handleCheck}
                disabled={!selectedRoom}
                className="mt-5 flex w-full items-center justify-center gap-2 rounded-lg bg-sky-600 px-4 py-3 font-semibold text-white shadow-sm transition hover:bg-sky-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-400 active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-50"
              >
                <Search className="h-4 w-4" />
                Check availability
              </button>
            </div>

            <ResultPanel
              result={result}
              start={startMin}
              end={endMin}
              explanation={explanation}
              onExplain={explainCurrentResult}
            />

            {selectedRoom && (
              <Timeline
                room={selectedRoom}
                candidateStart={startMin}
                candidateEnd={endMin}
                currentTime={CURRENT_TIME_MIN}
              />
            )}
          </section>
        </div>

        <p className="mt-8 text-center text-xs text-slate-400">
          Prototype · Fictional sample data · No bookings are saved or changed
        </p>
      </main>
    </div>
  );
}

function getReasonCode(result: CheckResult): string {
  if (result.verdict === 'available') return 'available';
  const reasons = result.reasons;
  if (reasons.some((reason) => reason.startsWith('Start must be earlier'))) {
    return 'invalid-time';
  }
  if (reasons.some((reason) => reason.startsWith('Start time must be after'))) {
    return 'past-time';
  }
  if (reasons.some((reason) => reason.startsWith('Bookings cannot be longer'))) {
    return 'duration-limit';
  }
  if (reasons.some((reason) => reason.includes('is currently blocked'))) {
    return 'blocked-room';
  }
  if (reasons.some((reason) => reason.startsWith('Overlaps existing booking'))) {
    return 'overlap';
  }
  return 'unavailable';
}

export default App;
