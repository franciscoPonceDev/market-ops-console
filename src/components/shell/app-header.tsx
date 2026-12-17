import type { ReactNode } from "react";
import { APP_NAME } from "@/lib/view-heading";
import { AssistantLink } from "./assistant-link";
import { ThemeToggle } from "./theme-toggle";

/** Page header. Controls are passed in so they can stay server-rendered. */
export function AppHeader({
  children,
  search,
}: {
  children?: ReactNode;
  search?: ReactNode;
}) {
  return (
    <header className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2 chrome border-b border-line bg-chrome px-4 py-2 lg:sticky lg:top-0 lg:z-10 lg:h-(--header-h)">
      <h1 className="text-lead font-semibold text-ink">{APP_NAME}</h1>
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
        {children}
        {search}
        <ThemeToggle />
        <AssistantLink />
      </div>
    </header>
  );
}
