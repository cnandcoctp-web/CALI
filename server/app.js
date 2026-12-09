import express from "express";
import path from "node:path";
import { fileURLToPath } from "node:url";
import fs from "node:fs";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

export function createApp({ distDir = path.join(__dirname, "..", "dist") } = {}) {
  const app = express();
  app.disable("x-powered-by");

  // Time endpoint: server clock (cloud NTP-synced), sampled at request handling time.
  app.get("/api/time", (_req, res) => {
    const ns = process.hrtime.bigint();
    res.set("Cache-Control", "no-store, no-cache, must-revalidate");
    res.json({ serverTimeMs: Date.now(), monotonicNs: ns.toString() });
  });

  app.get("/api/health", (_req, res) => {
    res.set("Cache-Control", "no-store");
    res.json({ ok: true });
  });

  if (fs.existsSync(distDir)) {
    app.use(express.static(distDir, { maxAge: "1h", index: "index.html" }));
    app.get("*", (req, res, next) => {
      if (req.path.startsWith("/api/")) return next();
      res.sendFile(path.join(distDir, "index.html"));
    });
  }
  return app;
}
