import { RadioRow } from "@/components/ui/radio-row";
import type { Mode } from "@/lib/search-params";

export type { Mode };

const OPTIONS: { value: Mode; label: string }[] = [
  { value: "executive", label: "Executive" },
  { value: "analyst", label: "Analyst" },
];

/** Controlled when enabled (onChange required). A disabled toggle needs no handler, so a server component can render it. */
export type ModeToggleProps = { value: Mode } & (
  | { disabled: true; onChange?: (mode: Mode) => void }
  | { disabled?: false; onChange: (mode: Mode) => void }
);

export function ModeToggle({ value, onChange, disabled }: ModeToggleProps) {
  return (
    <RadioRow
      legend="View"
      name="view-mode"
      options={OPTIONS}
      value={value}
      disabled={disabled}
      onChange={onChange}
    />
  );
}
