import { Router } from "express";
import healthRoute from "./health.route";
import walletRoute from "./wallet.route";

/**
 * ------------------------------------------------------------------
 * APP ROUTES
 * ------------------------------------------------------------------
 * Registers all API route modules.
 */

const router = Router();

router.use("/health", healthRoute);
router.use("/wallets", walletRoute);

export default router;
