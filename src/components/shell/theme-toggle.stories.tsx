import preview from "../../../.storybook/preview";
import { ThemeToggle } from "./theme-toggle";

// Shown on the header bar, where it lives. Not clicked here: a click saves the theme and would carry over to other stories.
const meta = preview.meta({
  title: "Shell/Theme toggle",
  component: ThemeToggle,
  decorators: [
    (Story) => (
      <div className="chrome bg-chrome p-4">
        <Story />
      </div>
    ),
  ],
});

export const Light = meta.story({ globals: { theme: "light" } });

export const Dark = meta.story({ globals: { theme: "dark" } });
