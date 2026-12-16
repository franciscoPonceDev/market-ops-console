import preview from "../../../.storybook/preview";
import { AppHeader } from "./app-header";
import { AppShell } from "./app-shell";

const meta = preview.meta({
  title: "Shell/App shell",
  component: AppShell,
  parameters: { layout: "fullscreen" },
});

// Layout only; App/Home shows the full page.
export const Default = meta.story({
  args: {
    header: <AppHeader />,
    assistant: <p>Assistant body</p>,
    children: <p>Main content</p>,
  },
});
