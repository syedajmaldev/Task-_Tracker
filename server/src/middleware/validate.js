import { RequestValidationError } from '../utils/httpError.js';

/**
 * Zod validation middleware factory.
 *
 * Usage:
 *   router.post('/register', validate(registerSchema), authController.register)
 *
 * `source` controls which part of the request to validate:
 *   'body' (default), 'query', or 'params'
 */
export function validate(schema, source = 'body') {
  return (req, res, next) => {
    const result = schema.safeParse(req[source]);
    if (!result.success) {
      return next(new RequestValidationError(
        result.error.issues.map((issue) => ({
          field: issue.path.join('.'),
          message: issue.message,
        }))
      ));
    }

    // Swap the raw input for the parsed data (coerced, defaults applied,
    // unknown keys stripped) so controllers only ever see validated values.
    //
    // Why defineProperty and not `req[source] = result.data`: Express 5 made
    // `req.query` a getter-only accessor, so plain assignment throws a
    // TypeError and every request with a query string would answer 500. An
    // own property on the request shadows that accessor. It stays `writable`
    // because the router reassigns `req.params` for each matched layer.
    Object.defineProperty(req, source, {
      value: result.data,
      writable: true,
      configurable: true,
      enumerable: true,
    });
    return next();
  };
}
