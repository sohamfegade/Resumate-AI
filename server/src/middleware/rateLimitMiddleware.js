import { ApiError } from '../utils/ApiError.js';

/**
 * Create an in-memory per-user sliding-window rate limiter for AI endpoints.
 * Limits costly LLM invocations while returning standard Retry-After headers.
 */
export function createUserRateLimiter({
  windowMs = 15 * 60 * 1000,
  maxRequests = 20,
  message = 'Too many AI requests in a short period. Please wait a moment and try again.',
} = {}) {
  const buckets = new Map();

  const middleware = (req, res, next) => {
    const key = req.user?._id?.toString() || req.ip || 'anonymous';
    const now = Date.now();
    const cutoff = now - windowMs;

    const existing = buckets.get(key) || [];
    const recent = existing.filter((ts) => ts > cutoff);

    if (recent.length >= maxRequests) {
      const oldestTs = recent[0];
      const retryAfterSeconds = Math.max(1, Math.ceil((oldestTs + windowMs - now) / 1000));
      res.set('Retry-After', String(retryAfterSeconds));
      return next(new ApiError(429, message, null, 'AI_RATE_LIMITED'));
    }

    recent.push(now);
    buckets.set(key, recent);
    return next();
  };

  middleware.resetAll = () => buckets.clear();
  return middleware;
}

export const aiRateLimiter = createUserRateLimiter({
  windowMs: 15 * 60 * 1000,
  maxRequests: 20,
});

export const authRateLimiter = createUserRateLimiter({
  windowMs: 15 * 60 * 1000,
  maxRequests: 30,
  message: 'Too many authentication attempts. Please wait a few minutes and try again.',
});
