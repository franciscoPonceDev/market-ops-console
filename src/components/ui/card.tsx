import type { ReactNode } from "react";

export function Card({
  title,
  titleId,
  level = 2,
  children,
}: {
  title: ReactNode;
  titleId: string;
  level?: 2 | 3 | 4;
  children: ReactNode;
}) {
  const Heading = `h${level}` as const;
  return (
    <div className="rounded-card border border-line bg-surface">
      <Heading
        id={titleId}
        className="px-(--card-inset) pt-(--card-inset) text-lead font-semibold text-ink"
      >
        {title}
      </Heading>
      {children}
    </div>
  );
}
