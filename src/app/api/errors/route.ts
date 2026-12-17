import { acceptBeacon } from "@/lib/accept-beacon";
import { errorReportSchema } from "@/lib/schemas/telemetry";

// A report is a few KB at most. The stack's limit in bytes, with room for multi-byte text.
const MAX_BYTES = 16_384;

/** Takes what the browser beacons when something fails, and writes it to the logs. */
export function POST(request: Request) {
  return acceptBeacon(request, {
    type: "client-error",
    schema: errorReportSchema,
    maxBytes: MAX_BYTES,
  });
}
