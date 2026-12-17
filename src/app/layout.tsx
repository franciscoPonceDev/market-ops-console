import type { Metadata } from "next";
import { NuqsAdapter } from "nuqs/adapters/next/app";
import { VercelSpeedInsights } from "@/components/vercel-speed-insights";
import { WebVitals } from "@/components/web-vitals";
import { APP_NAME } from "@/lib/view-heading";
import { atkinson } from "./fonts";
import "./globals.css";

export const metadata: Metadata = {
  title: APP_NAME,
  description: "Market performance dashboard with a citing assistant",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    // public/theme.js may set data-theme before React loads, so the attribute can differ from the server's.
    <html
      lang="en"
      className={`${atkinson.variable} h-full antialiased`}
      suppressHydrationWarning
    >
      <head>
        {/* Blocking on purpose: it must run before the first paint. */}
        {/* eslint-disable-next-line @next/next/no-sync-scripts -- see above */}
        <script src="/theme.js" />
      </head>
      <body className="min-h-full flex flex-col">
        <NuqsAdapter>{children}</NuqsAdapter>
        <WebVitals />
        <VercelSpeedInsights />
      </body>
    </html>
  );
}
