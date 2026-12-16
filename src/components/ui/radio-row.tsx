import { cn } from "@/lib/cn";

export type RadioOption<V extends string> = { value: V; label: string };

/** One group of radios in a row. Controlled; a disabled row needs no handler. */
export function RadioRow<V extends string>({
  legend,
  legendVisible = false,
  name,
  options,
  value,
  disabled,
  wrap = false,
  onChange,
}: {
  legend: string;
  /** The legend is read aloud either way; this also shows it. */
  legendVisible?: boolean;
  name: string;
  options: readonly RadioOption<V>[];
  value: V;
  disabled?: boolean;
  /** Let the options flow onto more lines on a narrow card. */
  wrap?: boolean;
  onChange?: (value: V) => void;
}) {
  return (
    <fieldset className={cn("flex items-center gap-1", wrap && "flex-wrap")}>
      <legend
        className={legendVisible ? "mr-2 text-body text-muted" : "sr-only"}
      >
        {legend}
      </legend>
      {options.map((option) => (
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
            name={name}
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
