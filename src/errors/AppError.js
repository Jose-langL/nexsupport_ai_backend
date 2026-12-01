export class AppError extends Error {
  constructor(statusCode, code, message, details) {
    super(message);
    this.name = 'AppError';
    this.statusCode = statusCode;
    this.code = code;
    if (details !== undefined) this.details = details;
  }

  static badRequest(code, message, details) {
    return new AppError(400, code, message, details);
  }

  static unauthorized(code, message, details) {
    return new AppError(401, code, message, details);
  }

  static forbidden(code, message, details) {
    return new AppError(403, code, message, details);
  }

  static notFound(code, message, details) {
    return new AppError(404, code, message, details);
  }

  static conflict(code, message, details) {
    return new AppError(409, code, message, details);
  }

  static tooManyRequests(code, message, details) {
    return new AppError(429, code, message, details);
  }

  static badGateway(code, message, details) {
    return new AppError(502, code, message, details);
  }

  static serviceUnavailable(code, message, details) {
    return new AppError(503, code, message, details);
  }

  static gatewayTimeout(code, message, details) {
    return new AppError(504, code, message, details);
  }
}
