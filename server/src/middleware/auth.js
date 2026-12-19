import User from '../models/User.js';
import RevokedToken from '../models/RevokedToken.js';
import { AppError } from '../utils/AppError.js';
import {
  AUTH_COOKIE_NAME,
  CSRF_COOKIE_NAME,
  verifyAuthToken,
} from '../utils/cookies.js';

/**
 * Authenticate requests using the HttpOnly JWT cookie and verify the session
 * has not been revoked on logout.
 */
export async function requireAuth(req, _res, next) {
  try {
    const token = req.cookies?.[AUTH_COOKIE_NAME];
    if (!token) {
      return next(new AppError('Authentication required', 401));
    }

    let payload;
    try {
      payload = verifyAuthToken(token);
    } catch (err) {
      const message =
        err.name === 'TokenExpiredError'
          ? 'Session expired. Please sign in again.'
          : 'Invalid authentication session';
      return next(new AppError(message, 401));
    }

    if (!payload?.sub || !payload?.jti) {
      return next(new AppError('Invalid authentication session', 401));
    }

    const revoked = await RevokedToken.exists({ jti: payload.jti });
    if (revoked) {
      return next(new AppError('Session has been invalidated. Please sign in again.', 401));
    }

    const user = await User.findById(payload.sub);
    if (!user) {
      return next(new AppError('User account no longer exists', 401));
    }

    req.user = user;
    req.auth = {
      jti: payload.jti,
      exp: payload.exp,
    };

    return next();
  } catch (error) {
    return next(error);
  }
}

/**
 * Double-submit CSRF protection for authenticated state-changing requests.
 */
export function verifyCsrf(req, _res, next) {
  if (['GET', 'HEAD', 'OPTIONS'].includes(req.method)) {
    return next();
  }

  const csrfCookie = req.cookies?.[CSRF_COOKIE_NAME];
  const csrfHeader = req.get('x-csrf-token');

  if (!csrfCookie || !csrfHeader || csrfCookie !== csrfHeader) {
    return next(new AppError('Invalid or missing CSRF token', 403));
  }

  return next();
}
