import { SlidersHorizontal } from 'lucide-react';

interface RoomFiltersProps {
  capacity: string;
  equipmentOptions: string[];
  selectedEquipment: string[];
  onCapacityChange: (value: string) => void;
  onEquipmentChange: (equipment: string[]) => void;
}

export function RoomFilters({
  capacity,
  equipmentOptions,
  selectedEquipment,
  onCapacityChange,
  onEquipmentChange,
}: RoomFiltersProps) {
  const toggleEquipment = (item: string) => {
    onEquipmentChange(
      selectedEquipment.includes(item)
        ? selectedEquipment.filter((selected) => selected !== item)
        : [...selectedEquipment, item],
    );
  };

  return (
    <div className="mb-4 rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
      <h3 className="mb-3 flex items-center gap-2 text-sm font-semibold text-slate-700">
        <SlidersHorizontal className="h-4 w-4 text-sky-600" />
        Find a room
      </h3>
      <label className="block">
        <span className="mb-1 block text-sm font-medium text-slate-600">
          Attendees
        </span>
        <input
          type="number"
          min="1"
          step="1"
          value={capacity}
          onChange={(event) => onCapacityChange(event.target.value)}
          placeholder="Any group size"
          className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-800 outline-none transition focus:border-sky-500 focus:ring-1 focus:ring-sky-500"
        />
      </label>
      <fieldset className="mt-4">
        <legend className="mb-2 text-sm font-medium text-slate-600">
          Required equipment
        </legend>
        <div className="grid grid-cols-2 gap-2">
          {equipmentOptions.map((item) => (
            <label key={item} className="flex items-center gap-2 text-sm text-slate-600">
              <input
                type="checkbox"
                checked={selectedEquipment.includes(item)}
                onChange={() => toggleEquipment(item)}
                className="h-4 w-4 rounded border-slate-300 text-sky-600 focus:ring-sky-500"
              />
              {item}
            </label>
          ))}
        </div>
      </fieldset>
    </div>
  );
}
