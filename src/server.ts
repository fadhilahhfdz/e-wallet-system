import app from "./app";
import { env } from "./config/env";

/**
 * ------------------------------------------------------------------
 * SERVER
 * ------------------------------------------------------------------
 * Starts the HTTP server.
 */

app.listen(env.port, () => {
  console.log(`E-wallet API running on port ${env.port}`);
});
