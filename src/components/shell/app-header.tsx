import type { ReactNode } from "react";
import { Search } from "lucide-react";
import { Button } from "@/components/ui/button";

/** Page header. Controls are passed in so they can stay server-rendered. */
export function AppHeader({ children }: { children?: ReactNode }) {
  return (
    <header className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2 border-b border-line bg-surface px-4 py-2 lg:sticky lg:top-0 lg:z-10 lg:h-(--header-h)">
      <h1 className="text-title font-semibold text-ink">
        Market Operations Console
      </h1>
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
        {children}
        <Button disabled>
          <Search aria-hidden="true" className="size-4" />
          Search markets
        </Button>
      </div>
    </header>
  );
}
