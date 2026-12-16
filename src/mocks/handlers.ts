import { http, HttpResponse } from "msw";
import { fixtureChat } from "./chat";

export const handlers = [
  fixtureChat,
  http.get("http://localhost/api/ping", () => HttpResponse.json({ ok: true })),
];
