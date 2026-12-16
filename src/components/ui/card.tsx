import type { ReactNode } from "react";

export function Card({
  title,
  titleId,
  children,
}: {
  title: string;
  titleId: string;
  children: ReactNode;
}) {
  return (
    <div className="rounded-card border border-line bg-surface">
      <h2 id={titleId} className="px-3 pt-3 text-lead font-semibold text-ink">
        {title}
      </h2>
      {children}
    </div>
  );
}
