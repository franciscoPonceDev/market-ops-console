import preview from "../../../.storybook/preview";
import { MapPanelsPlaceholder } from "./map-panels-placeholder";

/** Shown in place of the map while its code loads. */
const meta = preview.meta({
  title: "Charts/Markets map loading",
  component: MapPanelsPlaceholder,
  args: { inset: true },
});

export const WithEurope = meta.story({});

export const WorldOnly = meta.story({ args: { inset: false } });

export const Dark = meta.story({ globals: { theme: "dark" } });
