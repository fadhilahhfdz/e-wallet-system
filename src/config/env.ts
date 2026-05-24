import "dotenv/config";

/**
 * ------------------------------------------------------------------
 * ENV CONFIG
 * ------------------------------------------------------------------
 * Centralizes environment variables used by the application.
 */

export const env = {
  nodeEnv: process.env.NODE_ENV ?? "development",
  port: Number(process.env.PORT ?? 4000),
  corsOrigin: process.env.CORS_ORIGIN ?? "*",
};
