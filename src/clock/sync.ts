export interface TimeSample {
  /** local clock (ms epoch) just before the request */
  t0: number;
  /** server clock (ms epoch) reported in the response */
  server: number;
  /** local clock (ms epoch) just after the response */
  t1: number;
}

export interface SyncResult {
  /** add to Date.now() to get corrected time (ms) */
  offsetMs: number;
  /** round-trip time of the chosen sample (ms) */
  rttMs: number;
  /** half the RTT: worst-case error bound from path asymmetry (ms) */
  uncertaintyMs: number;
  samplesUsed: number;
}

/**
 * NTP-style offset estimate: for each sample, offset = server - midpoint(t0, t1).
 * The sample with the smallest round-trip time has the tightest error bound, so it is chosen.
 */
export function computeOffset(samples: TimeSample[]): SyncResult {
  const valid = samples.filter(
    (s) => Number.isFinite(s.t0) && Number.isFinite(s.t1) && Number.isFinite(s.server) && s.t1 >= s.t0,
  );
  if (valid.length === 0) throw new Error("No valid samples");
  let best = valid[0];
  for (const s of valid) if (s.t1 - s.t0 < best.t1 - best.t0) best = s;
  const rtt = best.t1 - best.t0;
  return {
    offsetMs: best.server - (best.t0 + best.t1) / 2,
    rttMs: rtt,
    uncertaintyMs: rtt / 2,
    samplesUsed: valid.length,
  };
}

export async function syncWithServer(
  fetchImpl: typeof fetch = fetch,
  url = "api/time",
  count = 8,
): Promise<SyncResult> {
  const samples: TimeSample[] = [];
  for (let i = 0; i < count; i++) {
    try {
      const t0 = performance.timeOrigin + performance.now();
      const res = await fetchImpl(`${url}?_=${i}-${Math.random()}`, { cache: "no-store" });
      const t1 = performance.timeOrigin + performance.now();
      if (!res.ok) continue;
      const body = (await res.json()) as { serverTimeMs?: unknown };
      if (typeof body.serverTimeMs !== "number") continue;
      samples.push({ t0, server: body.serverTimeMs, t1 });
    } catch {
      /* skip failed sample */
    }
  }
  return computeOffset(samples);
}

export function pad(n: number, w = 2): string {
  return String(Math.trunc(n)).padStart(w, "0");
}

export function formatClock(ms: number, utc: boolean): { time: string; millis: string; date: string } {
  const d = new Date(ms);
  const h = utc ? d.getUTCHours() : d.getHours();
  const m = utc ? d.getUTCMinutes() : d.getMinutes();
  const s = utc ? d.getUTCSeconds() : d.getSeconds();
  const y = utc ? d.getUTCFullYear() : d.getFullYear();
  const mo = utc ? d.getUTCMonth() : d.getMonth();
  const da = utc ? d.getUTCDate() : d.getDate();
  const wd = utc ? d.getUTCDay() : d.getDay();
  const days = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
  const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  const millis = utc ? d.getUTCMilliseconds() : d.getMilliseconds();
  return {
    time: `${pad(h)}:${pad(m)}:${pad(s)}`,
    millis: pad(millis, 3),
    date: `${days[wd]}, ${da} ${months[mo]} ${y}`,
  };
}
