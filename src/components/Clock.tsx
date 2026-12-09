import { useCallback, useEffect, useRef, useState } from "react";
import { formatClock, syncWithServer, type SyncResult } from "../clock/sync";

const RESYNC_MS = 5 * 60 * 1000;

type Status = "syncing" | "synced" | "offline";

export default function Clock() {
  const offset = useRef(0);
  const [sync, setSync] = useState<SyncResult | null>(null);
  const [status, setStatus] = useState<Status>("syncing");
  const [lastSync, setLastSync] = useState<number | null>(null);
  const [now, setNow] = useState(() => Date.now());
  const [utc, setUtc] = useState(false);

  const doSync = useCallback(async () => {
    setStatus("syncing");
    try {
      const r = await syncWithServer();
      offset.current = r.offsetMs;
      setSync(r);
      setLastSync(Date.now() + r.offsetMs);
      setStatus("synced");
    } catch {
      offset.current = 0;
      setSync(null);
      setStatus("offline");
    }
  }, []);

  useEffect(() => {
    void doSync();
    const id = setInterval(() => void doSync(), RESYNC_MS);
    return () => clearInterval(id);
  }, [doSync]);

  useEffect(() => {
    const id = setInterval(() => setNow(Date.now() + offset.current), 33);
    return () => clearInterval(id);
  }, []);

  const f = formatClock(now, utc);
  const tz = utc ? "UTC" : Intl.DateTimeFormat().resolvedOptions().timeZone;
  const badge =
    status === "synced" ? "Synced to server NTP time" : status === "syncing" ? "Syncing…" : "Offline – showing device clock";

  return (
    <section className="clock card">
      <div className={`badge ${status}`}>{badge}</div>
      <div className="time" aria-live="off">
        <span>{f.time}</span>
        <span className="ms">.{f.millis}</span>
      </div>
      <div className="date">{f.date}</div>
      <div className="muted">{tz}</div>

      <div className="row center gap">
        <div className="seg" role="group" aria-label="Time zone">
          <button className={!utc ? "on" : ""} onClick={() => setUtc(false)}>
            Local
          </button>
          <button className={utc ? "on" : ""} onClick={() => setUtc(true)}>
            UTC
          </button>
        </div>
        <button onClick={() => void doSync()} disabled={status === "syncing"}>
          Re-sync
        </button>
      </div>

      <dl className="stats">
        <dt>Device clock offset</dt>
        <dd>{sync ? `${sync.offsetMs >= 0 ? "+" : ""}${sync.offsetMs.toFixed(1)} ms` : "n/a"}</dd>
        <dt>Network round trip</dt>
        <dd>{sync ? `${sync.rttMs.toFixed(1)} ms` : "n/a"}</dd>
        <dt>Error bound</dt>
        <dd>{sync ? `± ${sync.uncertaintyMs.toFixed(1)} ms` : "n/a"}</dd>
        <dt>Last sync</dt>
        <dd>{lastSync ? formatClock(lastSync, utc).time : "never"}</dd>
      </dl>
      <p className="muted small">
        The time shown is the app server's clock (kept in step with network time by its cloud host), corrected for network delay using the
        lowest-latency of 8 samples. It is NTP-grade (typically within tens of milliseconds), not a direct reading of an atomic clock.
      </p>
    </section>
  );
}
