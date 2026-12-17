import { Suspense } from "react";
import { ErrorBoundary } from "@/components/ui/error-boundary";
import { Chat } from "@/components/chat/chat";
import {
  ContextChip,
  ContextChipPlaceholder,
} from "@/components/chat/context-chip";
import { CommandPalette } from "@/components/palette/command-palette";
import { Dashboard } from "@/components/dashboard/dashboard";
import { DashboardSkeleton } from "@/components/dashboard/dashboard-skeleton";
import { HeaderControls } from "@/components/dashboard/header-controls";
import { AppHeader } from "@/components/shell/app-header";
import { AppShell } from "@/components/shell/app-shell";
import { ModeToggle } from "@/components/shell/mode-toggle";
import { PeriodPicker } from "@/components/shell/period-picker";
import type { Dataset } from "@/lib/schemas/dataset";

// The URL is read in the browser, so the header controls, the dashboard and the chat's context chip each wait behind their own boundary; chat itself sits outside them.
export function HomeView({ dataset }: { dataset: Dataset }) {
  const { periods, latestPeriod } = dataset.meta;
  return (
    <AppShell
      assistant={
        <ErrorBoundary
          variant="inline"
          message="The assistant ran into a problem."
        >
          <Chat
            dataset={dataset}
            contextChip={
              <Suspense fallback={<ContextChipPlaceholder />}>
                <ContextChip dataset={dataset} />
              </Suspense>
            }
          />
        </ErrorBoundary>
      }
      header={
        <AppHeader
          search={
            <ErrorBoundary variant="inline" message="Search isn't available.">
              <CommandPalette dataset={dataset} />
            </ErrorBoundary>
          }
        >
          <Suspense
            fallback={
              <>
                <ModeToggle value="executive" disabled />
                <PeriodPicker periods={periods} value={latestPeriod} disabled />
              </>
            }
          >
            <ErrorBoundary
              variant="inline"
              message="Couldn't show these controls."
            >
              <HeaderControls periods={periods} latestPeriod={latestPeriod} />
            </ErrorBoundary>
          </Suspense>
        </AppHeader>
      }
    >
      <Suspense fallback={<DashboardSkeleton />}>
        <Dashboard dataset={dataset} />
      </Suspense>
    </AppShell>
  );
}
