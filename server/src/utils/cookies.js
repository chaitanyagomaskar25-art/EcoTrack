import crypto from 'node:crypto';
import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';
import { AppError } from './AppError.js';

export const AUTH_COOKIE_NAME = 'ecotrack_token';
export const CSRF_COOKIE_NAME = 'ecotrack_csrf';
const SEVEN_DAYS_MS = 7 * 24 * 60 * 60 * 1000;

function getJwtSecret() {
  const secret = process.env.JWT_SECRET || env.jwtSecret;
  if (!secret) {
    throw new AppError('JWT_SECRET is not configured on the server', 500);
  }
  return secret;
}

function getCookieOptions(httpOnly) {
  const isProd = env.nodeEnv === 'production';
  return {
    httpOnly,
    secure: isProd,
    sameSite: isProd ? 'none' : 'lax',
    path: '/',
  };
}

/**
 * Sign an access JWT with a unique jti for session revocation support.
 */
export function signAuthToken(userId) {
  const jti = crypto.randomUUID();
  const token = jwt.sign(
    { sub: userId.toString(), jti },
    getJwtSecret(),
    { expiresIn: env.jwtExpiresIn || '7d' }
  );
  return { token, jti };
}

/**
 * Verify JWT and return decoded payload.
 */
export function verifyAuthToken(token) {
  return jwt.verify(token, getJwtSecret());
}

/**
 * Set HttpOnly auth cookie and matching double-submit CSRF cookie.
 * Returns the generated csrfToken so cross-origin SPAs (e.g. Vercel -> Render)
 * can send it in the X-CSRF-Token header without needing cross-domain document.cookie access.
 */
export function setAuthCookies(res, token) {
  const csrfToken = crypto.randomBytes(24).toString('hex');

  res.cookie(AUTH_COOKIE_NAME, token, {
    ...getCookieOptions(true),
    maxAge: SEVEN_DAYS_MS,
  });

  res.cookie(CSRF_COOKIE_NAME, csrfToken, {
    ...getCookieOptions(false),
    maxAge: SEVEN_DAYS_MS,
  });

  return csrfToken;
}

/**
 * Return the existing CSRF cookie token, or issue a new one if missing.
 */
export function ensureCsrfCookie(req, res) {
  const existing = req.cookies?.[CSRF_COOKIE_NAME];
  if (existing) {
    return existing;
  }
  const csrfToken = crypto.randomBytes(24).toString('hex');
  res.cookie(CSRF_COOKIE_NAME, csrfToken, {
    ...getCookieOptions(false),
    maxAge: SEVEN_DAYS_MS,
  });
  return csrfToken;
}

/**
 * Clear auth and CSRF cookies on logout.
 */
export function clearAuthCookies(res) {
  res.clearCookie(AUTH_COOKIE_NAME, getCookieOptions(true));
  res.clearCookie(CSRF_COOKIE_NAME, getCookieOptions(false));
}
