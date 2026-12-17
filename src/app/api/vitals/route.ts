import { acceptBeacon } from "@/lib/accept-beacon";
import { vitalSchema } from "@/lib/schemas/telemetry";

// A metric is well under 1 KB.
const MAX_BYTES = 2_048;

/** Takes the page's web vitals, and writes them to the logs. */
export function POST(request: Request) {
  return acceptBeacon(request, {
    type: "web-vital",
    schema: vitalSchema,
    maxBytes: MAX_BYTES,
  });
}
