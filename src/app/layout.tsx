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
    <html lang="en" className={`${atkinson.variable} h-full antialiased`}>
      <body className="min-h-full flex flex-col">
        <NuqsAdapter>{children}</NuqsAdapter>
        <WebVitals />
        <VercelSpeedInsights />
      </body>
    </html>
  );
}
