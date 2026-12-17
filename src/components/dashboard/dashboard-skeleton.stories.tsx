import preview from "../../../.storybook/preview";
import { DashboardSkeleton } from "./dashboard-skeleton";

const meta = preview.meta({
  title: "Dashboard/Dashboard skeleton",
  component: DashboardSkeleton,
});

export const Default = meta.story({});

/** In a narrow container the blocks take their taller, stacked heights. */
export const Narrow = meta.story({
  render: () => (
    <div className="w-96">
      <DashboardSkeleton />
    </div>
  ),
});
