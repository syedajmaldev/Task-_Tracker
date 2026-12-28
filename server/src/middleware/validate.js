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
    // Replace raw input with parsed (coerced + stripped) data
    req[source] = result.data;
    return next();
  };
}
