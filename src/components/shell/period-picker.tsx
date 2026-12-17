import { FIELD_CONTROL } from "@/components/ui/field-control";
import { formatPeriod } from "@/lib/format";

/** Controlled when enabled (onChange required). A disabled picker needs no handler, so a server component can render it. */
export type PeriodPickerProps = { periods: string[]; value: string } & (
  | { disabled: true; onChange?: (period: string) => void }
  | { disabled?: false; onChange: (period: string) => void }
);

export function PeriodPicker({
  periods,
  value,
  onChange,
  disabled,
}: PeriodPickerProps) {
  // Periods are "YYYY-MM", so reverse string order is newest first.
  const newestFirst = [...periods].sort().reverse();
  return (
    <label className="flex items-center gap-2 text-body text-muted">
      <span>Period</span>
      <select
        value={value}
        disabled={disabled}
        onChange={
          onChange ? (event) => onChange(event.target.value) : undefined
        }
        className={`${FIELD_CONTROL} disabled:cursor-not-allowed disabled:text-muted`}
      >
        {newestFirst.map((period) => (
          <option key={period} value={period}>
            {formatPeriod(period)}
          </option>
        ))}
      </select>
    </label>
  );
}
