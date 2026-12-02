import { describe, expect, it } from "vitest";
import { budgetSearchResults } from "../src/domain/budgetSearchResults.js";

describe("budgetSearchResults", () => {
  it("caps results and chars while keeping url/title", () => {
    const out = budgetSearchResults(
      [
        { title: "a", url: "https://a.test", snippet: "x".repeat(500) },
        { title: "b", url: "https://b.test", snippet: "y".repeat(500) },
        { title: "c", url: "https://c.test", snippet: "z".repeat(500) },
        { title: "d", url: "https://d.test", snippet: "w".repeat(100) },
      ],
      3,
      1200,
    );
    expect(out.results.length).toBeLessThanOrEqual(3);
    expect(out.text.length).toBeLessThanOrEqual(1200);
    expect(out.results.every((r) => r.url.startsWith("https://"))).toBe(true);
  });
});
