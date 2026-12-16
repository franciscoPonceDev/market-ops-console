import { describe, expect, it } from "vitest";
import data from "@/data/data.json";
import { DatasetSchema } from "./dataset";

describe("DatasetSchema", () => {
  it("parses the real dataset", () => {
    const parsed = DatasetSchema.parse(data);
    expect(parsed.series).toHaveLength(1560);
    expect(parsed.markets).toHaveLength(13);
  });
});
