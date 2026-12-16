import { definePreview } from "@storybook/nextjs-vite";
import addonA11y from "@storybook/addon-a11y";
import addonDocs from "@storybook/addon-docs";
import { Atkinson_Hyperlegible_Next } from "next/font/google";
import "../src/app/globals.css";

// Same font as the app's root layout, so stories render with the real face.
const atkinson = Atkinson_Hyperlegible_Next({
  variable: "--font-atkinson",
  subsets: ["latin"],
});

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
      return <Story />;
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
