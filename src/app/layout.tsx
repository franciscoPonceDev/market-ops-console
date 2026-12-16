import type { Metadata } from "next";
import { NuqsAdapter } from "nuqs/adapters/next/app";
import { atkinson } from "./fonts";
import "./globals.css";

export const metadata: Metadata = {
  title: "Market Operations Console",
  description: "Market performance dashboard with a citing assistant",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${atkinson.variable} h-full antialiased`}>
      <body className="min-h-full flex flex-col">
        <NuqsAdapter>{children}</NuqsAdapter>
      </body>
    </html>
  );
}
