import type { ReactNode } from "react";

/** A whole page that only says something, with a way on from there. */
export function PageMessage({
  title,
  message,
  children,
}: {
  title: string;
  message: string;
  children: ReactNode;
}) {
  return (
    <main className="mx-auto flex max-w-lg flex-1 flex-col items-start justify-center gap-4 p-6">
      <h1 className="text-view font-semibold text-ink">{title}</h1>
      <p className="text-body text-ink">{message}</p>
      {children}
    </main>
  );
}
