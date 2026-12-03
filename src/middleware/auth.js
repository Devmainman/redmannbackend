import jwt from 'jsonwebtoken';
import User from '../models/User.js';
import { PERMISSIONS } from '../config/constants.js';
import { httpError } from '../utils/httpError.js';

export function signToken(user) {
  return jwt.sign({ sub: String(user._id), role: user.role }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRES_IN || '7d',
  });
}

export async function requireAuth(req, _res, next) {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : null;
  if (!token) return next(httpError(401, 'Authentication required'));
  try {
    const payload = jwt.verify(token, process.env.JWT_SECRET);
    const user = await User.findById(payload.sub);
    if (!user || !user.active) return next(httpError(401, 'Account not active'));
    req.user = user;
    next();
  } catch {
    next(httpError(401, 'Session expired, please sign in again'));
  }
}

/** requirePermission('content') – checks role against PERMISSIONS map */
export const requirePermission = (permission) => (req, _res, next) => {
  const allowed = PERMISSIONS[permission] || [];
  if (!req.user || !allowed.includes(req.user.role)) {
    return next(httpError(403, 'You do not have access to this area'));
  }
  next();
};
