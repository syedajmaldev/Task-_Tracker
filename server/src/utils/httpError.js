/**
 * Errors the central error handler knows how to turn into a response.
 * Lives outside middleware/ so controllers and services can throw them
 * without depending on the error-handling middleware itself.
 */

/** An error that carries the HTTP status code to answer with. */
export class HttpError extends Error {
  constructor(statusCode, message) {
    super(message);
    this.name = 'HttpError';
    this.statusCode = statusCode;
  }
}

/**
 * Request input failed Zod validation. `errors` is the per-field list
 * ([{ field, message }]) that ends up in the response body.
 */
export class RequestValidationError extends HttpError {
  constructor(errors) {
    super(422, 'Validation failed');
    this.name = 'RequestValidationError';
    this.errors = errors;
  }
}

/**
 * Factory kept for call sites that read naturally as a sentence:
 *   throw createError(404, 'Task not found')
 */
export function createError(statusCode, message) {
  return new HttpError(statusCode, message);
}
