import { http, HttpResponse } from "msw";
import { z } from "zod";
import type { AlertRule } from "@/lib/schemas/alerts";

const Body = z.object({ rules: z.array(z.custom<AlertRule>()) });

/** A rules endpoint with its own memory. `hold` keeps saves waiting until the returned function is called. */
export function alertsApi(initial: AlertRule[] = []) {
  const state = { rules: initial, saves: [] as AlertRule[][] };
  let gate = Promise.resolve();
  const hold = () => {
    let release = () => {};
    gate = new Promise((resolve) => (release = resolve));
    return release;
  };
  const handlers = [
    http.get("*/api/alerts", () => HttpResponse.json({ rules: state.rules })),
    http.put("*/api/alerts", async ({ request }) => {
      const { rules } = Body.parse(await request.json());
      state.saves.push(rules);
      await gate;
      if (new URL(request.url).searchParams.get("fail") === "1")
        return new HttpResponse(null, { status: 500 });
      state.rules = rules;
      return HttpResponse.json({ rules });
    }),
  ];
  return { state, hold, handlers };
}
