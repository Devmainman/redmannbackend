import { httpError } from '../utils/httpError.js';

/**
 * Honeypot + timing check. The public forms include a hidden "website" field
 * (bots fill it) and "startedAt" (ms timestamp when the form was rendered).
 */
export function spamGuard(req, _res, next) {
  const { website, startedAt } = req.body || {};
  if (website) return next(httpError(400, 'Submission rejected.'));
  if (startedAt && Date.now() - Number(startedAt) < 2500) {
    return next(httpError(400, 'That was quick! Please review your details and submit again.'));
  }
  delete req.body.website;
  delete req.body.startedAt;
  next();
}
