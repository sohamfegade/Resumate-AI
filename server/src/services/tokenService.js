import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';

/**
 * Sign a JWT access token for an authenticated user.
 * @param {string} userId
 * @returns {string}
 */
export function signAccessToken(userId) {
  return jwt.sign({ sub: userId }, env.jwtSecret, {
    expiresIn: env.jwtExpiresIn,
  });
}

/**
 * Verify a JWT access token and return its decoded payload.
 * @param {string} token
 */
export function verifyAccessToken(token) {
  return jwt.verify(token, env.jwtSecret);
}

