// @vitest-environment node
import { NextRequest } from "next/server";
import { describe, expect, it } from "vitest";
import { getDataset } from "@/lib/data/get-dataset";
import { liveUpdateSchema } from "@/lib/schemas/live";
import { GET } from "./route";

const get = (query: string) =>
  GET(new NextRequest(`http://localhost/api/live${query}`));

describe("GET /api/live", () => {
  it("returns a valid update, the same one when repeated", async () => {
    const res = await get("?tick=7");
    expect(res.status).toBe(200);
    const body: unknown = await res.json();
    const parsed = liveUpdateSchema(await getDataset()).safeParse(body);
    expect(parsed.success).toBe(true);
    expect(parsed.data?.tick).toBe(7);
    expect(await (await get("?tick=7")).json()).toEqual(body);
  });

  it.each([
    ["missing", ""],
    ["empty", "?tick="],
    ["negative", "?tick=-1"],
    ["fractional", "?tick=1.5"],
    ["not a number", "?tick=abc"],
    ["in exponent form", "?tick=1e3"],
    ["huge", "?tick=99999999999"],
  ])("answers 400 for a tick that is %s", async (_, query) => {
    const res = await get(query);
    expect(res.status).toBe(400);
    expect(await res.json()).toEqual({ error: "Invalid tick" });
  });
});
