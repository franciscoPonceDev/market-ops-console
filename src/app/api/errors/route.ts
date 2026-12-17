import { readCappedBody } from "@/lib/read-capped-body";
import { errorReportSchema } from "@/lib/schemas/telemetry";

// A report is a few KB at most. The stack's limit in bytes, with room for multi-byte text.
const MAX_BYTES = 16_384;

/** Takes what the browser beacons when something fails, and writes it to the logs. */
export async function POST(request: Request) {
  const text = await readCappedBody(request, MAX_BYTES);
  if (text === null) return new Response(null, { status: 413 });
  let body: unknown;
  try {
    body = JSON.parse(text);
  } catch {
    return new Response(null, { status: 400 });
  }
  const report = errorReportSchema.safeParse(body);
  if (!report.success) return new Response(null, { status: 400 });
  console.log(JSON.stringify({ type: "client-error", ...report.data }));
  return new Response(null, { status: 204 });
}
