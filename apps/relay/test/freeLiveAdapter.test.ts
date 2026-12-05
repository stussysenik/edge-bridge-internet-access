import { describe, expect, it, vi } from "vitest";
import { FreeLiveAdapter } from "../src/freeLiveAdapter.js";

describe("FreeLiveAdapter", () => {
  it("returns weather from open-meteo", async () => {
    const fetchMock = vi.fn(async (input: string | URL) => {
      const url = String(input);
      if (url.includes("geocoding-api.open-meteo.com")) {
        return new Response(JSON.stringify({ results: [{ name: "Prague", country: "Czechia", latitude: 50.0875, longitude: 14.4213, admin1: "Prague" }] }), { status: 200 });
      }
      if (url.includes("api.open-meteo.com")) {
        return new Response(JSON.stringify({
          current: { time: "2026-12-05T10:00", temperature_2m: 7.2, apparent_temperature: 5.1, relative_humidity_2m: 70, precipitation: 0, weather_code: 2, wind_speed_10m: 9.3 },
          current_units: { temperature_2m: "°C", wind_speed_10m: "km/h", precipitation: "mm" },
        }), { status: 200 });
      }
      return new Response("not found", { status: 404 });
    });
    const adapter = new FreeLiveAdapter(fetchMock as unknown as typeof fetch);
    const results = await adapter.search("what is the current temperature in prague?", 3, AbortSignal.timeout(5000));
    expect(results).toHaveLength(1);
    const r = results[0]!;
    expect(r.title).toContain("Prague");
    expect(r.snippet).toContain("temperature: 7.2");
    expect(r.snippet).toContain("partly cloudy");
    expect(r.url).toContain("open-meteo.com");
  });

  it("returns crypto price from coingecko", async () => {
    const fetchMock = vi.fn(async () => {
      return new Response(JSON.stringify({ bitcoin: { usd: 70123, eur: 65000, usd_24h_change: 1.23, last_updated_at: 1760000000 } }), { status: 200 });
    });
    const adapter = new FreeLiveAdapter(fetchMock as unknown as typeof fetch);
    const results = await adapter.search("bitcoin price now", 3, AbortSignal.timeout(5000));
    expect(results).toHaveLength(1);
    const r = results[0]!;
    expect(r.title).toContain("Bitcoin");
    expect(r.snippet).toContain("usd: 70123");
  });
});
