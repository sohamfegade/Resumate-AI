import dotenv from 'dotenv';

dotenv.config();

const requiredInProduction = ['MONGODB_URI', 'JWT_SECRET'];

const rawClientUrls = process.env.CLIENT_URL || 'http://localhost:5173';
const parsedOrigins = rawClientUrls
  .split(',')
  .map((url) => url.trim().replace(/\/+$/, ''))
  .filter(Boolean);

const PRODUCTION_ORIGINS = ['https://resumate-ai-client.vercel.app'];
const allowedOrigins =
  process.env.NODE_ENV === 'production'
    ? [...new Set([...parsedOrigins, ...PRODUCTION_ORIGINS])]
    : parsedOrigins;

export const env = {
  nodeEnv: process.env.NODE_ENV || 'development',
  port: Number(process.env.PORT) || 5000,
  mongodbUri: process.env.MONGODB_URI || '',
  jwtSecret: process.env.JWT_SECRET || '',
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '7d',
  clientUrl: allowedOrigins[0] || 'http://localhost:5173',
  allowedOrigins,
  geminiApiKey: process.env.GEMINI_API_KEY || '',
  geminiModel: process.env.GEMINI_MODEL || 'gemini-3.5-flash-lite',
};

/**
 * Validate critical environment variables before starting the HTTP server.
 */
export function validateEnv() {
  const missing = [];

  if (!env.mongodbUri) {
    missing.push('MONGODB_URI');
  }
  if (!env.jwtSecret) {
    missing.push('JWT_SECRET');
  }

  if (env.nodeEnv === 'production') {
    for (const key of requiredInProduction) {
      if (!process.env[key]) {
        missing.push(key);
      }
    }
    if (env.jwtSecret.length < 32 || env.jwtSecret.includes('replace_with')) {
      throw new Error('JWT_SECRET must be a strong secret of at least 32 characters in production.');
    }
  }

  if (missing.length > 0) {
    const uniqueMissing = [...new Set(missing)];
    throw new Error(
      `Missing required environment variables: ${uniqueMissing.join(', ')}. Check your server/.env file.`
    );
  }
}
