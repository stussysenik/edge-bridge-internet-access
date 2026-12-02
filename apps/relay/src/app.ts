import { Hono } from "hono";
import { cors } from "hono/cors";
import { MAX_RESULTS, UPSTREAM_TIMEOUT_MS, normalizeResults, validateQuery, type SearchPort } from "./domain.js";

export interface RelayEnv {
  searchPort: SearchPort;
}

export function createApp(env: RelayEnv) {
  const app = new Hono();

  app.use(
    "/v1/tools/*",
    cors({
      origin: "*",
      allowMethods: ["POST", "OPTIONS"],
      allowHeaders: ["Content-Type"],
    }),
  );

  app.options("/v1/tools/search", (c) => c.body(null, 204));

  app.post("/v1/tools/search", async (c) => {
    let body: unknown;
    try {
      body = await c.req.json();
    } catch {
      return c.json({ error: { code: "invalid_query", message: "query must be 1..200 chars" } }, 400);
    }

    const query = (body as { query?: unknown } | null)?.query;
    const validation = validateQuery(query);
    if (!validation.ok) {
      return c.json({ error: { code: "invalid_query", message: validation.message } }, 400);
    }

    const startedAt = Date.now();
    try {
      const signal = AbortSignal.timeout(UPSTREAM_TIMEOUT_MS);
      const results = await env.searchPort.search(validation.value, MAX_RESULTS, signal);
      return c.json({
        results: normalizeResults(results, MAX_RESULTS),
        relayLatencyMs: Date.now() - startedAt,
      });
    } catch (error) {
      const isTimeout = error instanceof Error && (error.name === "TimeoutError" || error.name === "AbortError");
      if (isTimeout) {
        return c.json({ error: { code: "upstream_timeout", message: "search provider timed out" } }, 502);
      }
      return c.json({ error: { code: "upstream_failed", message: "search provider failed" } }, 502);
    }
  });

  return app;
}
