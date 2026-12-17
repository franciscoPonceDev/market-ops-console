"use client";

import { useReportWebVitals } from "next/web-vitals";
import { sendBeacon } from "@/lib/send-beacon";
import { vitalSchema } from "@/lib/schemas/telemetry";

/** Next calls it for the metrics so far when it changes, so it must be the same function every time. */
function report(metric: Record<string, unknown>) {
  // Checked against what the server takes, so a metric it would refuse isn't sent.
  const vital = vitalSchema.safeParse({
    id: metric.id,
    name: metric.name,
    value: metric.value,
    rating: metric.rating,
    navigationType: metric.navigationType,
    // The query holds what the reader chose, and isn't wanted in the logs.
    path: window.location.pathname,
  });
  if (vital.success) sendBeacon("/api/vitals", vital.data);
}

/** Sends the page's web vitals to /api/vitals. Draws nothing. */
export function WebVitals() {
  useReportWebVitals(report);
  return null;
}
