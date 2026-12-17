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
    <fieldset className={cn("flex items-center gap-2", wrap && "flex-wrap")}>
      <legend
        className={legendVisible ? "mr-1 text-body text-muted" : "sr-only"}
      >
        {legend}
      </legend>
      {options.map((option) => {
        const selected = value === option.value;
        return (
          // The real radio sits invisibly over the whole segment, so it is the hit target.
          <label
            key={option.value}
            className={cn(
              "relative flex min-h-8 items-center rounded-control border px-3 text-body has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-focus",
              segmentLook(selected, disabled),
            )}
          >
            <input
              type="radio"
              name={name}
              value={option.value}
              checked={selected}
              disabled={disabled}
              onChange={onChange ? () => onChange(option.value) : undefined}
              className={cn(
                "absolute inset-0 m-0 size-full opacity-0 outline-none",
                disabled ? "cursor-not-allowed" : "cursor-pointer",
              )}
            />
            {option.label}
          </label>
        );
      })}
    </fieldset>
  );
}

/**
 * Selected is a fill plus a border (not an outline: that is the focus ring), from the segment tokens, which the header remaps.
 * Forced colours drop author colours, so the selected segment names system colours to keep its fill and border. It opts out of the rest, as the browser paints a plate behind the text that would hide it.
 */
function segmentLook(selected: boolean, disabled: boolean | undefined): string {
  if (disabled)
    return selected
      ? "cursor-not-allowed border-control bg-sunken font-medium text-muted forced-colors:border-[GrayText] forced-colors:bg-[Canvas] forced-colors:text-[GrayText] forced-colors:underline"
      : "cursor-not-allowed border-line text-muted forced-colors:border-[GrayText] forced-colors:text-[GrayText]";
  return selected
    ? "cursor-pointer border-segment-border bg-segment font-medium text-on-segment forced-colors:border-[Highlight] forced-colors:bg-[Highlight] forced-color-adjust-none forced-colors:text-[HighlightText] forced-colors:has-[:focus-visible]:outline-[CanvasText]"
    : "cursor-pointer border-line text-ink hover:bg-hover";
}
