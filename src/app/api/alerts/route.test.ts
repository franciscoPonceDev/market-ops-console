// @vitest-environment node
import { NextRequest } from "next/server";
import { describe, expect, it } from "vitest";
import type { AlertRule } from "@/lib/schemas/alerts";
import { GET, PUT } from "./route";

const URL_ = "http://localhost/api/alerts";

const rule: AlertRule = {
  metric: "attainment",
  operator: "below",
  threshold: 95,
  scope: "all",
  severity: "warning",
};

const get = (cookie?: string) =>
  GET(new NextRequest(URL_, { headers: cookie ? { cookie } : {} }));

const put = (body: unknown, query = "") =>
  PUT(
    new NextRequest(URL_ + query, {
      method: "PUT",
      body: typeof body === "string" ? body : JSON.stringify(body),
    }),
  );

/** The Cookie header a browser would send back. */
const cookieFrom = (res: Response) =>
  res.headers.get("set-cookie")?.split(";")[0];

describe("GET /api/alerts", () => {
  it.each([
    ["no cookie", undefined],
    ["a cookie that isn't JSON", "alert-rules=nonsense"],
    [
      "rules that no longer validate",
      `alert-rules=${encodeURIComponent('{"rules":[{}]}')}`,
    ],
  ])("answers with no rules for %s", async (_, cookie) => {
    const res = await get(cookie);
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ rules: [] });
  });
});

describe("PUT /api/alerts", () => {
  it("saves the rules for the next GET", async () => {
    const res = await put({ rules: [rule] });
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ rules: [rule] });
    expect(await (await get(cookieFrom(res))).json()).toEqual({
      rules: [rule],
    });
  });

  it("keeps the cookie from scripts and other routes", async () => {
    const header = (await put({ rules: [rule] })).headers.get("set-cookie");
    expect(header).toMatch(/; Path=\/api\/alerts/);
    expect(header).toMatch(/; HttpOnly/);
    expect(header).toMatch(/; SameSite=lax/i);
    expect(header).toMatch(/; Max-Age=\d+/);
  });
});

describe("PUT /api/alerts, refused", () => {
  it.each([
    ["invalid rules", { rules: [{ ...rule, threshold: 500 }] }],
    ["a body that isn't JSON", "nope"],
  ])("answers 400 and writes nothing for %s", async (_, body) => {
    const res = await put(body);
    expect(res.status).toBe(400);
    expect(res.headers.get("set-cookie")).toBeNull();
  });
});

describe("PUT /api/alerts?fail=1", () => {
  it("answers 500 and writes nothing", async () => {
    const res = await put({ rules: [rule] }, "?fail=1");
    expect(res.status).toBe(500);
    expect(res.headers.get("set-cookie")).toBeNull();
  });
});

describe("the alert rules cookie", () => {
  it("holds 20 of the longest rules within a browser's 4096 bytes", async () => {
    const markets = [
      "us",
      "ca",
      "de",
      "gb",
      "fr",
      "it",
      "es",
      "br",
      "mx",
      "cn",
    ];
    const rules = Array.from({ length: 20 }, (_, index) => ({
      ...rule,
      metric: "attainment" as const,
      operator: "below" as const,
      threshold: 199.9,
      scope: `market:${markets[index % 10]}`,
      severity: index < 10 ? ("critical" as const) : ("warning" as const),
    }));
    const res = await put({ rules });
    expect(res.status).toBe(200);
    expect(res.headers.get("set-cookie")?.length).toBeLessThan(4096);
  });
});

describe("PUT /api/alerts size", () => {
  it("answers 413 to a body that is too big", async () => {
    const res = await put({ rules: [rule], padding: "x".repeat(100_000) });
    expect(res.status).toBe(413);
  });

  it("still takes 20 rules written with indentation", async () => {
    const rules = Array.from({ length: 20 }, (_, index) => ({
      ...rule,
      scope: `market:${["us", "ca", "de", "gb", "fr", "it", "es", "br", "mx", "cn"][index % 10]}`,
      severity: index < 10 ? ("critical" as const) : ("warning" as const),
    }));
    const res = await PUT(
      new NextRequest(URL_, {
        method: "PUT",
        body: JSON.stringify({ rules }, null, 4),
      }),
    );
    expect(res.status).toBe(200);
  });
});
