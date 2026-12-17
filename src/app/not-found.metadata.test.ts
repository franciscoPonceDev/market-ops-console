import { describe, expect, it } from "vitest";
import { metadata } from "./not-found";

describe("not-found.tsx metadata", () => {
  it("gives the 404 its own title", () => {
    expect(metadata.title).toBe("Page not found · Market Operations Console");
  });
});
