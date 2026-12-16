import { http, HttpResponse } from "msw";

export const handlers = [
  http.get("http://localhost/api/ping", () => HttpResponse.json({ ok: true })),
];
