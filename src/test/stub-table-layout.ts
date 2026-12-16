import { afterAll, beforeAll } from "vitest";

const sizes = [
  "offsetHeight",
  "offsetWidth",
  "clientHeight",
  "clientWidth",
] as const;

/** jsdom has no layout: gives the scroll box and its rows a size for this file's tests, or nothing is in the window. */
export function stubTableLayout() {
  const originals = sizes.map((name) =>
    Object.getOwnPropertyDescriptor(HTMLElement.prototype, name),
  );
  beforeAll(() => {
    sizes.forEach((name, i) =>
      Object.defineProperty(HTMLElement.prototype, name, {
        configurable: true,
        get(this: HTMLElement) {
          if (this.tagName === "TR") return 32;
          if (this.hasAttribute("data-scroll-x")) return 384;
          return originals[i]?.get?.call(this) ?? 0;
        },
      }),
    );
  });
  afterAll(() => {
    sizes.forEach((name, i) => {
      const original = originals[i];
      if (original)
        Object.defineProperty(HTMLElement.prototype, name, original);
      else Reflect.deleteProperty(HTMLElement.prototype, name);
    });
  });
}
