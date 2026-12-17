import { NextResponse, type NextRequest } from "next/server";
import { getDataset } from "@/lib/data/get-dataset";
import { liveUpdate } from "@/lib/live/generate";
import { tickParamSchema } from "@/lib/schemas/live";

export async function GET(request: NextRequest) {
  const tick = tickParamSchema.safeParse(
    request.nextUrl.searchParams.get("tick"),
  );
  if (!tick.success)
    return NextResponse.json({ error: "Invalid tick" }, { status: 400 });
  return NextResponse.json(liveUpdate(await getDataset(), tick.data));
}
