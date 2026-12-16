import type { ReactNode } from "react";
import { Sparkle } from "lucide-react";

/** Container for assistant output. Always labelled; children are plain text only. */
export function AiSurface({ children }: { children: ReactNode }) {
  return (
    <div className="rounded-card border-l-2 border-ai-border bg-ai-surface p-4">
      <p className="mb-2 flex items-center gap-1 text-caption font-medium text-ai-text">
        <Sparkle aria-hidden="true" className="size-4" />
        AI-generated
      </p>
      <div className="text-lead leading-7 text-ink">{children}</div>
    </div>
  );
}
