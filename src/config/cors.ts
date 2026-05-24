import { CorsOptions } from "cors";
import { env } from "./env";

/**
 * ------------------------------------------------------------------
 * CORS CONFIG
 * ------------------------------------------------------------------
 * Keeps cross-origin settings in one place.
 */

export const corsOptions: CorsOptions = {
  origin: env.corsOrigin === "*" ? "*" : env.corsOrigin.split(","),
  credentials: true,
};
