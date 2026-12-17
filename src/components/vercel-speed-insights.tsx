import { SpeedInsights } from "@vercel/speed-insights/next";

/** Its script is served by Vercel and 404s anywhere else. Decided on the server, so other hosts never download the component. */
export function VercelSpeedInsights() {
  return process.env.VERCEL ? <SpeedInsights /> : null;
}
