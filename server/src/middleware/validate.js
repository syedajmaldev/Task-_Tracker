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
      const err = new Error('Validation failed');
      err.name = 'ZodValidationError';
      err.errors = result.error.issues.map((issue) => ({
        field: issue.path.join('.'),
        message: issue.message,
      }));
      return next(err);
    }
    // Replace raw input with parsed (coerced + stripped) data.
    // Express 5 exposes req.query as a getter-only accessor, so a plain
    // `req.query = ...` throws a TypeError. Defining an own property on the
    // request instance shadows that accessor (and works for body/params too).
    // `writable` stays true because the router reassigns req.params per layer.
    Object.defineProperty(req, source, {
      value: result.data,
      writable: true,
      configurable: true,
      enumerable: true,
    });
    return next();
  };
}
