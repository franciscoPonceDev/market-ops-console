import { cn } from "@/lib/cn";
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
    <fieldset className="flex items-center gap-1">
      <legend className="sr-only">View</legend>
      {OPTIONS.map((option) => (
        <label
          key={option.value}
          className={cn(
            "flex min-h-8 items-center gap-2 rounded-control px-2 text-body has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-focus",
            disabled
              ? "cursor-not-allowed text-muted"
              : "cursor-pointer text-ink",
          )}
        >
          <input
            type="radio"
            name="view-mode"
            value={option.value}
            checked={value === option.value}
            disabled={disabled}
            onChange={onChange ? () => onChange(option.value) : undefined}
            className="size-4 accent-accent outline-none"
          />
          {option.label}
        </label>
      ))}
    </fieldset>
  );
}
