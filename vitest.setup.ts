import "@testing-library/jest-dom/vitest";
import { cleanup, configure } from "@testing-library/react";
import { afterAll, afterEach, beforeAll } from "vitest";
import { server } from "@/mocks/server";

// jsdom has no layout, so nothing ever resizes.
globalThis.ResizeObserver ??= class {
  observe() {}
  unobserve() {}
  disconnect() {}
};

// jsdom doesn't implement scrolling.
if (typeof Element !== "undefined")
  Element.prototype.scrollIntoView ??= function scrollIntoView() {};

// Lazy-loaded code can take over the default second when every file runs at once.
configure({ asyncUtilTimeout: 5_000 });

beforeAll(() => server.listen({ onUnhandledFrame: "error" }));
afterEach(() => {
  cleanup();
  server.resetHandlers();
  // Saved chats must not leak into the next test.
  if (typeof window !== "undefined") window.localStorage.clear();
});
afterAll(() => server.close());

// Recharts draws nothing into a zero-sized box, so give its wrapper one.
if (typeof HTMLElement !== "undefined") {
  const sized = (name: "clientWidth" | "clientHeight", value: number) => {
    const native = Object.getOwnPropertyDescriptor(Element.prototype, name);
    Object.defineProperty(HTMLElement.prototype, name, {
      configurable: true,
      get(this: HTMLElement) {
        return this.classList.contains("recharts-wrapper")
          ? value
          : (native?.get?.call(this) ?? 0);
      },
    });
  };
  sized("clientWidth", 640);
  sized("clientHeight", 240);
}
