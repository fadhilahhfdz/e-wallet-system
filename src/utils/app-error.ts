import { HttpStatus } from "../constants/http-status";

/**
 * Custom application error class
 * Used to handle operational errors consistently
 */

export class AppError extends Error {
  statusCode: number;

  constructor(message: string, statusCode: number = HttpStatus.INTERNAL_SERVER_ERROR) {
    super(message);
    this.statusCode = statusCode;
  }
}
