import { Request, Response } from "express";
import { HttpStatus } from "../constants/http-status";
import {
  createWalletSchema,
  moneyOperationSchema,
  transferSchema,
} from "../dtos/wallet.dto";
import { walletService } from "../services/wallet.service";
import { catchAsync } from "../utils/catch-async";
import { successResponse } from "../utils/response";

/**
 * ------------------------------------------------------------------
 * WALLET CONTROLLER
 * ------------------------------------------------------------------
 * Responsible for wallet HTTP requests and standardized responses.
 */

export const createWallet = catchAsync(async (req: Request, res: Response) => {
  const dto = createWalletSchema.parse(req.body);
  const result = await walletService.createWallet(dto);

  return successResponse(res, result, HttpStatus.CREATED);
});

export const getWallet = catchAsync(async (req: Request, res: Response) => {
  const result = await walletService.getWallet(req.params.id as string);

  return successResponse(res, result);
});

export const getWalletLedger = catchAsync(
  async (req: Request, res: Response) => {
    const result = await walletService.getLedger(req.params.id as string);

    return successResponse(res, result);
  },
);

export const topUpWallet = catchAsync(async (req: Request, res: Response) => {
  const dto = moneyOperationSchema.parse(req.body);
  const result = await walletService.topUp(req.params.id as string, dto);

  return successResponse(res, result);
});

export const payWallet = catchAsync(async (req: Request, res: Response) => {
  const dto = moneyOperationSchema.parse(req.body);
  const result = await walletService.pay(req.params.id as string, dto);

  return successResponse(res, result);
});

export const transferWallet = catchAsync(
  async (req: Request, res: Response) => {
    const dto = transferSchema.parse(req.body);
    const result = await walletService.transfer(dto);

    return successResponse(res, result);
  },
);

export const suspendWallet = catchAsync(async (req: Request, res: Response) => {
  const result = await walletService.suspendWallet(req.params.id as string);

  return successResponse(res, result);
});
