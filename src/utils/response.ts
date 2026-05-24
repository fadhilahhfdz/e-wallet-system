import { Response } from "express";
import { HttpStatus } from "../constants/http-status";

/**
 * Sends a standardized success response.
 */

export const successResponse = (
  res: Response,
  data: unknown,
  statusCode: number = HttpStatus.OK,
) => {
  return res.status(statusCode).json({
    success: true,
    data,
  });
};
