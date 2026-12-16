import { NextResponse, type NextRequest } from "next/server";
import { getDataset } from "@/lib/data/get-dataset";
import { alertSettingsSchema, type AlertRule } from "@/lib/schemas/alerts";

// A mock with no database: the rules live in the caller's cookie, so every server instance agrees.
const COOKIE = "alert-rules";

async function parseRules(
  text: string | undefined,
): Promise<{ rules: AlertRule[] } | null> {
  let body: unknown;
  try {
    body = JSON.parse(text ?? "");
  } catch {
    return null;
  }
  const parsed = alertSettingsSchema(await getDataset()).safeParse(body);
  return parsed.success ? parsed.data : null;
}

export async function GET(request: NextRequest) {
  const saved = await parseRules(request.cookies.get(COOKIE)?.value);
  return NextResponse.json(saved ?? { rules: [] });
}

export async function PUT(request: NextRequest) {
  // The demo switch for a failed save, so the rollback can be seen.
  if (request.nextUrl.searchParams.get("fail") === "1")
    return NextResponse.json({ error: "Save failed" }, { status: 500 });
  const saved = await parseRules(await request.text());
  if (!saved)
    return NextResponse.json({ error: "Invalid rules" }, { status: 400 });
  const response = NextResponse.json(saved);
  response.cookies.set(COOKIE, JSON.stringify(saved), {
    path: "/api/alerts",
    httpOnly: true,
    sameSite: "lax",
    maxAge: 60 * 60 * 24 * 365,
  });
  return response;
}
