import preview from "../../../.storybook/preview";
import { AlertFlag } from "./alert-flag";

const meta = preview.meta({
  title: "Alerts/AlertFlag",
  component: AlertFlag,
});

export const Critical = meta.story({ args: { severity: "critical" } });
export const Warning = meta.story({ args: { severity: "warning" } });
