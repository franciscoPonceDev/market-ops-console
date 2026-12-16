import preview from "../../.storybook/preview";
import Home from "./page";

const meta = preview.meta({
  title: "App/Home",
  component: Home,
  parameters: { layout: "fullscreen" },
});

export const Default = meta.story({});
