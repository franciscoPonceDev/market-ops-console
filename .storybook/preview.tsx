import { definePreview } from "@storybook/nextjs-vite";
import addonA11y from "@storybook/addon-a11y";
import addonDocs from "@storybook/addon-docs";
import { NuqsTestingAdapter } from "nuqs/adapters/testing";
import { atkinson } from "../src/app/fonts";
import "../src/app/globals.css";

export default definePreview({
  addons: [addonA11y(), addonDocs()],
  initialGlobals: { theme: "system" },
  globalTypes: {
    theme: {
      description: "Colour theme",
      toolbar: {
        title: "Theme",
        icon: "circlehollow",
        items: [
          { value: "system", title: "System" },
          { value: "light", title: "Light" },
          { value: "dark", title: "Dark" },
        ],
        dynamicTitle: true,
      },
    },
  },
  decorators: [
    (Story, context) => {
      const root = document.documentElement;
      root.classList.add(atkinson.variable);
      const theme: unknown = context.globals["theme"];
      if (theme === "light" || theme === "dark") {
        root.setAttribute("data-theme", theme);
      } else {
        root.removeAttribute("data-theme");
      }
      return (
        <NuqsTestingAdapter>
          <Story />
        </NuqsTestingAdapter>
      );
    },
  ],
  parameters: {
    controls: {
      matchers: {
        color: /(background|color)$/i,
        date: /Date$/i,
      },
    },
    // Fail story tests on axe violations instead of only reporting them.
    a11y: { test: "error" },
  },
});
