import { Request, Response } from "express";
import { healthService } from "../services/health.service";
import { catchAsync } from "../utils/catch-async";
import { successResponse } from "../utils/response";

/**
 * ------------------------------------------------------------------
 * HEALTH CONTROLLER
 * ------------------------------------------------------------------
 * Handles health check HTTP requests.
 */

export const healthCheck = catchAsync(async (_req: Request, res: Response) => {
  const result = await healthService.check();

  return successResponse(res, result);
});
