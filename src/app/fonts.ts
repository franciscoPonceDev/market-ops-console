import { Atkinson_Hyperlegible_Next } from "next/font/google";

/** The app's only typeface. Shared with Storybook so stories render with the real face. */
export const atkinson = Atkinson_Hyperlegible_Next({
  variable: "--font-atkinson",
  subsets: ["latin"],
});
