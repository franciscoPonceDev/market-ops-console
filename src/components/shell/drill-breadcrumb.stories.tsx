import preview from "../../../.storybook/preview";
import { DrillBreadcrumb } from "./drill-breadcrumb";

const meta = preview.meta({
  title: "Shell/Drill breadcrumb",
  component: DrillBreadcrumb,
});

export const Default = meta.story({
  args: {
    items: [
      { label: "Markets", href: "/" },
      { label: "Europe", href: "/?region=eu" },
      { label: "Germany" },
    ],
  },
});
