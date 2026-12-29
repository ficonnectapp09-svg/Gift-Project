import { AppError } from '../utils/AppError.js';

export function validateSchema(schema) {
  return (req, _res, next) => {
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      const details = parsed.error.issues.map((i) => ({
        path: i.path.join('.'),
        message: i.message,
      }));
      return next(new AppError(400, 'Validation failed', 'VALIDATION_ERROR', details));
    }
    req.body = parsed.data;
    next();
  };
}
