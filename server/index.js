import { createApp } from "./app.js";

// Databricks Apps provides the port via DATABRICKS_APP_PORT; PORT/8000 are fallbacks for local use.
const port = Number(process.env.DATABRICKS_APP_PORT || process.env.PORT || 8000);
const host = "0.0.0.0";

createApp().listen(port, host, () => {
  console.log(`sci-hub listening on http://${host}:${port}`);
});
