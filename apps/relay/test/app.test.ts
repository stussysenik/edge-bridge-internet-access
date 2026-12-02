import { describe, expect, it } from "vitest";
import { createApp } from "../src/app.js";
import type { SearchPort } from "../src/domain.js";

class FakeSearch implements SearchPort {
  calls: Array<{ q: string; limit: number }> = [];
  async search(query: string, limit: number): Promise<Array<{ title: string; url: string; snippet: string }>> {
    this.calls.push({ q: query, limit });
    return [
      { title: "t1", url: "https://1.test", snippet: "s1" },
      { title: "t2", url: "https://2.test", snippet: "s2" },
      { title: "t3", url: "https://3.test", snippet: "s3" },
      { title: "t4", url: "https://4.test", snippet: "s4" },
    ];
  }
}

describe("relay app", () => {
  it("handles preflight", async () => {
    const app = createApp({ searchPort: new FakeSearch() });
    const res = await app.request("/v1/tools/search", { method: "OPTIONS", headers: { Origin: "http://localhost:5173" } });
    expect(res.status).toBe(204);
    expect(res.headers.get("access-control-allow-origin")).toBe("*");
  });

  it("returns normalized search results", async () => {
    const search = new FakeSearch();
    const app = createApp({ searchPort: search });
    const res = await app.request("/v1/tools/search", {
      method: "POST",
      headers: { "content-type": "application/json", Origin: "http://localhost:5173" },
      body: JSON.stringify({ query: "prague weather" }),
    });
    expect(res.status).toBe(200);
    const body = await res.json() as any;
    expect(body.results).toHaveLength(3);
    expect(body.relayLatencyMs).toBeTypeOf("number");
    expect(search.calls[0]).toEqual({ q: "prague weather", limit: 3 });
  });

  it("rejects invalid query", async () => {
    const app = createApp({ searchPort: new FakeSearch() });
    const res = await app.request("/v1/tools/search", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ query: "" }),
    });
    expect(res.status).toBe(400);
    const body = await res.json() as any;
    expect(body.error.code).toBe("invalid_query");
  });
});
