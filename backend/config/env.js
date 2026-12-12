import dotenv from 'dotenv';
import crypto from 'crypto';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

dotenv.config({ path: path.resolve(__dirname, '..', '.env') });

const rawOrigins = (process.env.FRONTEND_URL || 'http://localhost:5173,http://127.0.0.1:5173')
  .split(',')
  .map((s) => s.trim().replace(/\/+$/, ''))
  .filter(Boolean);

const ephemeralDevJwtSecret = crypto.randomBytes(48).toString('hex');

const rawOllamaKey = (process.env.OLLAMA_API_KEY || '').trim();
const rawOpenAiKey = (process.env.OPENAI_API_KEY || '').trim();
const rawAiProvider = (
  process.env.AI_PROVIDER ||
  (rawOllamaKey ? 'ollama-cloud' : rawOpenAiKey ? 'openai' : 'auto')
)
  .trim()
  .toLowerCase();
const rawOllamaBase = (process.env.OLLAMA_BASE_URL || '').trim().replace(/\/+$/, '');

export const env = {
  PORT: Number(process.env.PORT) || 5000,
  NODE_ENV: process.env.NODE_ENV || 'development',
  IS_VERCEL: Boolean(process.env.VERCEL),
  MONGODB_URI: (process.env.MONGODB_URI || '').trim(),
  MONGODB_DIRECT_URI: (process.env.MONGODB_DIRECT_URI || '').trim(),
  MONGODB_DB_NAME: (process.env.MONGODB_DB_NAME || 'bloomrakshak').trim(),
  JWT_SECRET:
    (process.env.JWT_SECRET || '').trim() ||
    (process.env.NODE_ENV === 'production' ? '' : ephemeralDevJwtSecret),
  JWT_CONFIGURED: Boolean((process.env.JWT_SECRET || '').trim()),
  AI_PROVIDER: rawAiProvider,
  OPENAI_API_KEY: rawOpenAiKey,
  OPENAI_MODEL: (process.env.OPENAI_MODEL || 'gpt-4o-mini').trim(),
  OPENAI_BASE_URL: (process.env.OPENAI_BASE_URL || 'https://api.openai.com/v1').trim().replace(/\/+$/, ''),
  GEMINI_API_KEY: (process.env.GEMINI_API_KEY || '').trim(),
  GEMINI_MODEL: (process.env.GEMINI_MODEL || '').trim(),
  OLLAMA_API_KEY: rawOllamaKey,
  OLLAMA_BASE_URL: rawOllamaBase || (rawOllamaKey ? 'https://ollama.com' : 'http://127.0.0.1:11434'),
  OLLAMA_LOCAL_BASE_URL: (process.env.OLLAMA_LOCAL_BASE_URL || 'http://127.0.0.1:11434').trim().replace(/\/+$/, ''),
  OLLAMA_VISION_MODEL: (process.env.OLLAMA_VISION_MODEL || '').trim(),
  OLLAMA_CHAT_MODEL: (process.env.OLLAMA_CHAT_MODEL || '').trim(),
  OLLAMA_MODEL: (process.env.OLLAMA_MODEL || '').trim(),
  OPENWEATHER_API_KEY: (process.env.OPENWEATHER_API_KEY || '').trim(),
  GOOGLE_GEOCODING_API_KEY: (process.env.GOOGLE_GEOCODING_API_KEY || '').trim(),
  CLOUDINARY_CLOUD_NAME: (process.env.CLOUDINARY_CLOUD_NAME || '').trim(),
  CLOUDINARY_API_KEY: (process.env.CLOUDINARY_API_KEY || '').trim(),
  CLOUDINARY_API_SECRET: (process.env.CLOUDINARY_API_SECRET || '').trim(),
  FRONTEND_ORIGINS: rawOrigins,
};

export function getConfigurationFlags() {
  return {
    mongodb: Boolean(env.MONGODB_URI || env.MONGODB_DIRECT_URI),
    jwt: Boolean(env.JWT_SECRET),
    jwtExplicitlySet: env.JWT_CONFIGURED,
    aiProvider: env.AI_PROVIDER,
    ollamaCloud: Boolean(env.OLLAMA_API_KEY),
    ollamaBaseUrl: env.OLLAMA_BASE_URL,
    ollamaVisionModel: env.OLLAMA_VISION_MODEL || env.OLLAMA_MODEL || null,
    ollamaChatModel: env.OLLAMA_CHAT_MODEL || env.OLLAMA_MODEL || null,
    openai: Boolean(env.OPENAI_API_KEY),
    openaiModel: env.OPENAI_MODEL,
    gemini: Boolean(env.GEMINI_API_KEY),
    geminiModel: env.GEMINI_MODEL || null,
    openWeather: Boolean(env.OPENWEATHER_API_KEY),
    googleGeocoding: Boolean(env.GOOGLE_GEOCODING_API_KEY),
    cloudinary: Boolean(
      env.CLOUDINARY_CLOUD_NAME && env.CLOUDINARY_API_KEY && env.CLOUDINARY_API_SECRET
    ),
  };
}
