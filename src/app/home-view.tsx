import { AppHeader } from "@/components/shell/app-header";
import { AppShell } from "@/components/shell/app-shell";
import { DrillBreadcrumb } from "@/components/shell/drill-breadcrumb";
import { ModeToggle } from "@/components/shell/mode-toggle";
import { PeriodPicker } from "@/components/shell/period-picker";
import { Chat } from "@/components/chat/chat";
import { MarketsOverview } from "@/components/markets/markets-overview";
import type { Dataset } from "@/lib/schemas/dataset";

// Mode and period are inert until Phase 5 puts them in the URL, so they render disabled.
export function HomeView({ dataset }: { dataset: Dataset }) {
  const { meta, regions, markets } = dataset;
  return (
    <AppShell
      assistant={<Chat dataset={dataset} />}
      header={
        <AppHeader>
          <ModeToggle value="executive" disabled />
          <PeriodPicker
            periods={meta.periods}
            value={meta.latestPeriod}
            disabled
          />
        </AppHeader>
      }
    >
      <div className="flex flex-col gap-4">
        <DrillBreadcrumb items={[{ label: "Portfolio" }]} />
        <MarketsOverview
          regions={regions}
          markets={markets}
          period={meta.latestPeriod}
        />
      </div>
    </AppShell>
  );
}
