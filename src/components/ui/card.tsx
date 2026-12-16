import type { ReactNode } from "react";
import { cn } from "@/lib/cn";

export function Card({
  title,
  titleId,
  children,
  className,
}: {
  title: string;
  titleId: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn("rounded-card border border-line bg-surface", className)}
    >
      <h2 id={titleId} className="px-3 pt-3 text-lead font-semibold text-ink">
        {title}
      </h2>
      {children}
    </div>
  );
}
