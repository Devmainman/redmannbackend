import { ZodError } from 'zod';

export function notFound(req, _res, next) {
  const err = new Error(`Not found: ${req.method} ${req.originalUrl}`);
  err.status = 404;
  next(err);
}

// eslint-disable-next-line no-unused-vars
export function errorHandler(err, _req, res, _next) {
  if (err instanceof ZodError) {
    return res.status(400).json({
      message: 'Please check the highlighted fields.',
      fields: Object.fromEntries(err.issues.map((i) => [i.path.join('.'), i.message])),
    });
  }
  if (err.code === 11000) {
    return res.status(409).json({ message: 'That record already exists.', fields: err.keyValue });
  }
  if (err.name === 'CastError') return res.status(400).json({ message: 'Invalid identifier.' });
  if (err.name === 'MulterError') return res.status(400).json({ message: err.message });

  const status = err.status || 500;
  if (status >= 500) console.error(err);
  res.status(status).json({
    message: status === 500 ? 'Something went wrong on our side. Please try again.' : err.message,
    ...(err.details ? { details: err.details } : {}),
  });
}
