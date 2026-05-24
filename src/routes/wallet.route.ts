import { Router } from "express";
import {
  createWallet,
  getWallet,
  getWalletLedger,
  payWallet,
  suspendWallet,
  topUpWallet,
  transferWallet,
} from "../controllers/wallet.controller";

/**
 * ------------------------------------------------------------------
 * WALLET ROUTES
 * ------------------------------------------------------------------
 * Handles wallet, payment, transfer, suspend, and ledger endpoints.
 */

const router = Router();

router.post("/", createWallet);
router.post("/transfer", transferWallet);
router.get("/:id", getWallet);
router.get("/:id/ledger", getWalletLedger);
router.post("/:id/topup", topUpWallet);
router.post("/:id/pay", payWallet);
router.post("/:id/suspend", suspendWallet);

export default router;
