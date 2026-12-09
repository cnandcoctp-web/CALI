import { describe, expect, it } from "vitest";
import { computeOffset, formatClock, syncWithServer } from "../src/clock/sync";
import { createApp } from "../server/app.js";
import type { AddressInfo } from "node:net";

describe("computeOffset", () => {
  it("returns zero offset when server is at the midpoint", () => {
    const r = computeOffset([{ t0: 1000, server: 1010, t1: 1020 }]);
    expect(r.offsetMs).toBe(0);
    expect(r.rttMs).toBe(20);
    expect(r.uncertaintyMs).toBe(10);
  });
  it("detects a local clock that is behind", () => {
    // local clock is 500 ms behind the server
    const r = computeOffset([{ t0: 1000, server: 1510, t1: 1020 }]);
    expect(r.offsetMs).toBe(500);
  });
  it("detects a local clock that is ahead", () => {
    const r = computeOffset([{ t0: 2000, server: 1510, t1: 2020 }]);
    expect(r.offsetMs).toBe(-500);
  });
  it("chooses the lowest round-trip sample", () => {
    const r = computeOffset([
      { t0: 0, server: 400, t1: 200 }, // rtt 200, offset 300
      { t0: 1000, server: 1105, t1: 1010 }, // rtt 10, offset 100
      { t0: 2000, server: 2300, t1: 2100 }, // rtt 100
    ]);
    expect(r.rttMs).toBe(10);
    expect(r.offsetMs).toBe(100);
    expect(r.samplesUsed).toBe(3);
  });
  it("ignores invalid samples and throws when none are valid", () => {
    expect(computeOffset([{ t0: 5, server: 1, t1: 3 }, { t0: 1, server: 2, t1: 3 }]).samplesUsed).toBe(1);
    expect(() => computeOffset([])).toThrow();
    expect(() => computeOffset([{ t0: NaN, server: 1, t1: 2 }])).toThrow();
  });
});

describe("formatClock", () => {
  it("formats UTC deterministically", () => {
    const ms = Date.UTC(2026, 11, 9, 7, 5, 3, 42);
    const f = formatClock(ms, true);
    expect(f.time).toBe("07:05:03");
    expect(f.millis).toBe("042");
    expect(f.date).toBe("Wednesday, 9 Dec 2026");
  });
});

describe("server /api/time end to end", () => {
  it("serves server time and the client sync works against it", async () => {
    const server = createApp({ distDir: "/nonexistent" }).listen(0);
    const port = (server.address() as AddressInfo).port;
    try {
      const base = `http://127.0.0.1:${port}/`;
      const res = await fetch(`${base}api/time`);
      expect(res.status).toBe(200);
      expect(res.headers.get("cache-control")).toContain("no-store");
      const body = (await res.json()) as { serverTimeMs: number };
      expect(Math.abs(body.serverTimeMs - Date.now())).toBeLessThan(2000);

      const wrapped: typeof fetch = (input, init) => fetch(`${base}${String(input)}`, init);
      const r = await syncWithServer(wrapped, "api/time", 5);
      expect(r.samplesUsed).toBe(5);
      expect(Math.abs(r.offsetMs)).toBeLessThan(50); // same machine
      expect(r.rttMs).toBeGreaterThanOrEqual(0);

      const h = await fetch(`${base}api/health`);
      expect(((await h.json()) as { ok: boolean }).ok).toBe(true);
    } finally {
      server.close();
    }
  });
});
