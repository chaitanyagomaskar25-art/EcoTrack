import bcrypt from 'bcryptjs';
import User from '../models/User.js';
import RevokedToken from '../models/RevokedToken.js';
import { AppError } from '../utils/AppError.js';
import {
  AUTH_COOKIE_NAME,
  clearAuthCookies,
  ensureCsrfCookie,
  setAuthCookies,
  signAuthToken,
  verifyAuthToken,
} from '../utils/cookies.js';
import { loginSchema, registerSchema } from '../validators/authValidators.js';

const BCRYPT_ROUNDS = 12;

export async function register(req, res, next) {
  try {
    const parsed = registerSchema.parse(req.body);

    const existing = await User.findOne({ email: parsed.email }).lean();
    if (existing) {
      return next(new AppError('An account with this email already exists', 409));
    }

    const passwordHash = await bcrypt.hash(parsed.password, BCRYPT_ROUNDS);

    const user = await User.create({
      name: parsed.name,
      email: parsed.email,
      passwordHash,
      accountType: parsed.accountType,
      location: parsed.location || {},
    });

    const { token } = signAuthToken(user._id);
    const csrfToken = setAuthCookies(res, token);

    return res.status(201).json({
      success: true,
      user: user.toJSON(),
      csrfToken,
    });
  } catch (error) {
    return next(error);
  }
}

export async function login(req, res, next) {
  try {
    const parsed = loginSchema.parse(req.body);

    const user = await User.findOne({ email: parsed.email }).select('+passwordHash');
    if (!user) {
      return next(new AppError('Invalid email or password', 401));
    }

    const passwordMatches = await bcrypt.compare(parsed.password, user.passwordHash);
    if (!passwordMatches) {
      return next(new AppError('Invalid email or password', 401));
    }

    const { token } = signAuthToken(user._id);
    const csrfToken = setAuthCookies(res, token);

    return res.status(200).json({
      success: true,
      user: user.toJSON(),
      csrfToken,
    });
  } catch (error) {
    return next(error);
  }
}

export async function logout(req, res, next) {
  try {
    const token = req.cookies?.[AUTH_COOKIE_NAME];
    if (token) {
      try {
        const payload = verifyAuthToken(token);
        if (payload?.jti && payload?.exp) {
          await RevokedToken.updateOne(
            { jti: payload.jti },
            {
              $setOnInsert: {
                jti: payload.jti,
                expiresAt: new Date(payload.exp * 1000),
              },
            },
            { upsert: true }
          );
        }
      } catch {
        // Token already expired or invalid; still clear cookies below.
      }
    }

    clearAuthCookies(res);

    return res.status(200).json({
      success: true,
      message: 'Logged out successfully',
    });
  } catch (error) {
    return next(error);
  }
}

export async function getMe(req, res) {
  const csrfToken = ensureCsrfCookie(req, res);
  return res.status(200).json({
    success: true,
    user: req.user.toJSON(),
    csrfToken,
  });
}
