import { http, HttpResponse, type JsonBodyType } from "msw";
import data from "@/data/data.json";
import { liveUpdate } from "@/lib/live/generate";
import { DatasetSchema } from "@/lib/schemas/dataset";
import { responseGate } from "./response-gate";

const dataset = DatasetSchema.parse(data);

type Answer = "update" | "fail" | { body: JsonBodyType };

/** A live endpoint with its own memory: it records the ticks asked for. `hold` keeps answers waiting until the returned function is called. */
export function liveApi() {
  const state = { ticks: [] as number[], answer: "update" as Answer };
  const { hold, opened } = responseGate();
  const handlers = [
    http.get("*/api/live", async ({ request }) => {
      const tick = Number(new URL(request.url).searchParams.get("tick"));
      state.ticks.push(tick);
      await opened();
      if (state.answer === "fail")
        return HttpResponse.json({ error: "down" }, { status: 500 });
      if (state.answer !== "update")
        return HttpResponse.json(state.answer.body);
      return HttpResponse.json(liveUpdate(dataset, tick));
    }),
  ];
  return {
    ticks: state.ticks,
    hold,
    handlers,
    answer: (next: Answer) => {
      state.answer = next;
    },
  };
}
