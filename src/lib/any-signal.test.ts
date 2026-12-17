import { afterEach, describe, expect, it, vi } from "vitest";
import { anySignal } from "./any-signal";

afterEach(() => vi.unstubAllGlobals());

// Browsers without AbortSignal.any take the hand-made path.
const withoutNative = () =>
  vi.stubGlobal("AbortSignal", {
    timeout: AbortSignal.timeout.bind(AbortSignal),
  });

describe("anySignal", () => {
  it("uses the native AbortSignal.any when there is one", () => {
    const a = new AbortController();
    const spy = vi.spyOn(AbortSignal, "any");
    anySignal([a.signal]);
    expect(spy).toHaveBeenCalledOnce();
    spy.mockRestore();
  });

  it("aborts when any source aborts, with its reason", () => {
    withoutNative();
    const a = new AbortController();
    const b = new AbortController();
    const signal = anySignal([a.signal, b.signal]);
    expect(signal.aborted).toBe(false);
    const reason = new Error("why");
    b.abort(reason);
    expect(signal.aborted).toBe(true);
    expect(signal.reason).toBe(reason);
  });

  it("is already aborted when a source is", () => {
    withoutNative();
    const a = new AbortController();
    a.abort(new Error("early"));
    const signal = anySignal([new AbortController().signal, a.signal]);
    expect(signal.aborted).toBe(true);
    expect((signal.reason as Error).message).toBe("early");
  });

  it("keeps a TimeoutError a TimeoutError", async () => {
    withoutNative();
    const timeout = AbortSignal.timeout(5);
    const signal = anySignal([new AbortController().signal, timeout]);
    await new Promise((resolve) =>
      timeout.addEventListener("abort", resolve, { once: true }),
    );
    expect((signal.reason as DOMException).name).toBe("TimeoutError");
  });

  it("removes its listeners from the other sources once one aborts", () => {
    withoutNative();
    const a = new AbortController();
    const b = new AbortController();
    const remove = vi.spyOn(b.signal, "removeEventListener");
    anySignal([a.signal, b.signal]);
    a.abort();
    expect(remove).toHaveBeenCalled();
  });
});
