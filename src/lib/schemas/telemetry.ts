import "@/lib/zod-without-eval";
import { z } from "zod";

// What a report may hold. The browser cuts to these before sending, so a refusal means something else sent it.
export const MAX_WHAT = 100;
export const MAX_MESSAGE = 500;
export const MAX_STACK = 4_000;
export const MAX_PATH = 200;

/** One failure, as the browser beacons it. */
export const errorReportSchema = z.strictObject({
  what: z.string().max(MAX_WHAT),
  name: z.string().max(MAX_WHAT),
  message: z.string().max(MAX_MESSAGE),
  stack: z.string().max(MAX_STACK),
  digest: z.string().max(MAX_WHAT).optional(),
  path: z.string().max(MAX_PATH),
});

export type ErrorReport = z.infer<typeof errorReportSchema>;

/** The metrics Next's useReportWebVitals reports. */
export const VITAL_NAMES = ["CLS", "FCP", "INP", "LCP", "TTFB"] as const;

/** Every navigation type in Next's useReportWebVitals documentation. */
export const NAVIGATION_TYPES = [
  "navigate",
  "reload",
  "prerender",
  "back-forward",
  "back-forward-cache",
  "restore",
  "soft-navigation",
] as const;

/** One metric, as the browser beacons it. */
export const vitalSchema = z.strictObject({
  id: z.string().max(MAX_WHAT),
  name: z.enum(VITAL_NAMES),
  value: z.number().finite(),
  rating: z.enum(["good", "needs-improvement", "poor"]),
  navigationType: z.enum(NAVIGATION_TYPES),
  path: z.string().max(MAX_PATH),
});

export type Vital = z.infer<typeof vitalSchema>;
