import {
  Shield,
  ShieldAlert,
  ShieldCheck,
  type LucideIcon,
} from "lucide-react";
import type { ChatEvent } from "@/lib/schemas/chat";

type Level = Extract<ChatEvent, { type: "done" }>["confidence"];

const LEVELS: Record<Level, { label: string; line: string; Icon: LucideIcon }> =
  {
    high: {
      label: "High confidence",
      line: "The assistant rates this well supported by the data.",
      Icon: ShieldCheck,
    },
    medium: {
      label: "Medium confidence",
      line: "The assistant rates this partly supported. Check the sources.",
      Icon: Shield,
    },
    low: {
      label: "Low confidence",
      line: "The assistant rates this weakly supported. Check it before acting.",
      Icon: ShieldAlert,
    },
  };

export function Confidence({ level }: { level: Level }) {
  const { label, line, Icon } = LEVELS[level];
  return (
    <div className="mt-3 text-small">
      <p className="flex items-center gap-1 font-medium text-ai-text">
        <Icon aria-hidden="true" className="size-4 shrink-0" />
        {label}
      </p>
      <p className="text-muted">{line}</p>
    </div>
  );
}
