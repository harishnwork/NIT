export class AppError extends Error {
  constructor(message, code = 'INTERNAL_SERVER_ERROR', statusCode = 500, details = undefined) {
    super(message);
    this.name = 'AppError';
    this.code = code;
    this.statusCode = statusCode;
    this.details = details;
  }
}

export const notFound = (resource) => new AppError(`${resource} not found`, 'NOT_FOUND', 404);
export const invalidInput = (message, details) =>
  new AppError(message, 'BAD_USER_INPUT', 400, details);
