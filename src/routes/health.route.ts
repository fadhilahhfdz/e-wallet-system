import { Router } from "express";
import { healthCheck } from "../controllers/health.controller";

/**
 * ------------------------------------------------------------------
 * HEALTH ROUTES
 * ------------------------------------------------------------------
 * Handles service health endpoints.
 */

const router = Router();

router.get("/", healthCheck);

export default router;
