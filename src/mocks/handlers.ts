import { http, HttpResponse } from "msw";
import { alertsApi } from "./alerts";
import { fixtureChat } from "./chat";

export const handlers = [
  fixtureChat,
  // No rules. A test that saves registers its own `alertsApi`.
  ...alertsApi().handlers,
  http.get("http://localhost/api/ping", () => HttpResponse.json({ ok: true })),
];
