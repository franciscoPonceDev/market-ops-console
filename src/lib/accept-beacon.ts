import type { z } from "zod";
import { readCappedBody } from "./read-capped-body";

/**
 * What a beacon route does: read the body up to `maxBytes`, check it against the schema and write one JSON log line.
 * 204 when it was taken, 400 when it isn't valid or was cut off, 403 from a page on another site, 413 when it is too big.
 */
export async function acceptBeacon(
  request: Request,
  {
    type,
    schema,
    maxBytes,
  }: { type: string; schema: z.ZodType<object>; maxBytes: number },
): Promise<Response> {
  // Browsers always say where a request comes from. Anything else could send whatever it likes anyway.
  const site = request.headers.get("Sec-Fetch-Site");
  if (site && site !== "same-origin")
    return new Response(null, { status: 403 });
  let body: unknown;
  try {
    const text = await readCappedBody(request, maxBytes);
    if (text === null) return new Response(null, { status: 413 });
    body = JSON.parse(text);
  } catch {
    return new Response(null, { status: 400 });
  }
  const parsed = schema.safeParse(body);
  if (!parsed.success) return new Response(null, { status: 400 });
  console.log(JSON.stringify({ type, ...parsed.data }));
  return new Response(null, { status: 204 });
}
