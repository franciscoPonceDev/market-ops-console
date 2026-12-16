import data from "@/data/data.json";
import { AppHeader } from "@/components/shell/app-header";
import { AppShell } from "@/components/shell/app-shell";
import { DrillBreadcrumb } from "@/components/shell/drill-breadcrumb";
import { ModeToggle } from "@/components/shell/mode-toggle";
import { PeriodPicker } from "@/components/shell/period-picker";
import { MarketsOverview } from "@/components/markets/markets-overview";

// Mode and period are inert until Phase 5 puts them in the URL, so they render disabled.
export default function Home() {
  return (
    <AppShell
      header={
        <AppHeader>
          <ModeToggle value="executive" disabled />
          <PeriodPicker
            periods={data.meta.periods}
            value={data.meta.latestPeriod}
            disabled
          />
        </AppHeader>
      }
    >
      <div className="flex flex-col gap-4">
        <DrillBreadcrumb items={[{ label: "Portfolio" }]} />
        <MarketsOverview
          regions={data.regions}
          markets={data.markets}
          period={data.meta.latestPeriod}
        />
      </div>
    </AppShell>
  );
}
