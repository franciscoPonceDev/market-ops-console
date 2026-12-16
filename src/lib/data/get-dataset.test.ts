import { afterEach, describe, expect, it, vi } from "vitest";

describe("getDataset", () => {
  afterEach(() => {
    vi.doUnmock("@/data/data.json");
    vi.resetModules();
  });

  it("returns the validated dataset", async () => {
    const { getDataset } = await import("./get-dataset");
    const dataset = await getDataset();
    expect(dataset.series).toHaveLength(1560);
  });

  it("throws when the data is invalid", async () => {
    vi.doMock("@/data/data.json", () => ({ default: { meta: {} } }));
    const { getDataset } = await import("./get-dataset");
    await expect(getDataset()).rejects.toThrow();
  });
});
