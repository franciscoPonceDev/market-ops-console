import type { LucideIcon } from "lucide-react";
import { cn } from "@/lib/cn";

/** What each icon in a chart means. */
export function IconKey({
  label,
  items,
}: {
  label: string;
  items: { label: string; Icon: LucideIcon; colour: string }[];
}) {
  return (
    <ul
      aria-label={label}
      className="flex flex-wrap gap-x-4 gap-y-1 text-small text-ink"
    >
      {items.map(({ label, Icon, colour }) => (
        <li key={label} className="flex items-center gap-1">
          <Icon aria-hidden="true" className={cn("size-4 shrink-0", colour)} />
          {label}
        </li>
      ))}
    </ul>
  );
}
