import preview from "../../../.storybook/preview";
import data from "@/data/data.json";
import { MarketsOverview } from "@/components/markets/markets-overview";
import { AppHeader } from "./app-header";
import { AppShell } from "./app-shell";
import { ModeToggle } from "./mode-toggle";
import { PeriodPicker } from "./period-picker";

const meta = preview.meta({
  title: "Shell/App shell",
  component: AppShell,
  parameters: { layout: "fullscreen" },
});

export const Default = meta.story({
  args: {
    header: (
      <AppHeader>
        <PeriodPicker
          periods={data.meta.periods}
          value={data.meta.latestPeriod}
          disabled
        />
        <ModeToggle value="executive" disabled />
      </AppHeader>
    ),
    children: (
      <MarketsOverview
        regions={data.regions}
        markets={data.markets}
        period={data.meta.latestPeriod}
      />
    ),
  },
});
