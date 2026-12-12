import { getConfigurationFlags } from '../config/env.js';
import { getDatabaseStatus } from '../config/db.js';
import { CROP_CATALOG } from '../config/crops.js';
import { CROP_RISK_RULES } from '../services/riskEngineService.js';
import { getAiEngineStatus } from '../services/aiProviderService.js';
import { verifyOpenWeatherStatus } from '../services/weatherService.js';
import { sendSuccess } from '../utilities/apiResponse.js';

export function getHealth(req, res) {
  const db = getDatabaseStatus();
  const status = db.connected || !db.configured ? 'ok' : 'degraded';
  return sendSuccess(res, {
    code: 'SYSTEM_HEALTH',
    message: 'BloomRakshak AI API is running',
    data: {
      service: 'BloomRakshak AI Backend',
      status,
      uptimeSeconds: Math.round(process.uptime()),
      timestamp: new Date().toISOString(),
      databaseConnected: db.connected,
      databaseConfigured: db.configured,
      databaseMode: db.connectionMode,
    },
  });
}

export async function getServiceStatus(req, res) {
  const flags = getConfigurationFlags();
  const db = getDatabaseStatus();
  const forceRefresh = req.query.refresh === '1';

  const [aiStatus, weatherStatus] = await Promise.all([
    getAiEngineStatus({ forceRefresh }),
    verifyOpenWeatherStatus({ forceRefresh }),
  ]);

  return sendSuccess(res, {
    code: 'SERVICE_STATUS',
    message: 'Integration readiness status',
    data: {
      timestamp: new Date().toISOString(),
      services: {
        backend: {
          name: 'Backend Server',
          configured: true,
          available: true,
          verified: true,
          status: 'operational',
          detail: `Express API online (uptime ${Math.round(process.uptime())}s)`,
        },
        database: {
          name: 'MongoDB Atlas',
          configured: flags.mongodb,
          available: db.connected,
          verified: db.connected,
          connectionMode: db.connectionMode,
          status: !flags.mongodb
            ? 'configuration_required'
            : db.connected
              ? 'connected'
              : 'connection_failed',
          detail: db.lastError || (db.connected ? `Connected (${db.connectionMode || 'atlas'})` : 'Awaiting MONGODB_URI'),
        },
        auth: {
          name: 'JWT Authentication',
          configured: flags.jwtExplicitlySet,
          available: flags.jwt,
          verified: flags.jwtExplicitlySet && db.connected,
          status: !flags.jwt
            ? 'configuration_required'
            : flags.jwtExplicitlySet
              ? db.connected
                ? 'operational'
                : 'unavailable'
              : 'unavailable',
          detail: !flags.jwtExplicitlySet
            ? 'Ephemeral dev secret active; set JWT_SECRET in backend/.env'
            : db.connected
              ? 'JWT signing and MongoDB session verification operational'
              : 'JWT configured; requires MongoDB Atlas connection for user login',
        },
        gemini: {
          name: 'AI Engine (OpenAI / Ollama Cloud / Gemini)',
          provider: aiStatus.provider,
          configured: aiStatus.configured,
          available: aiStatus.available,
          verified: aiStatus.verified,
          visionSupported: aiStatus.visionSupported,
          modelIdentifier: aiStatus.modelIdentifier,
          status: aiStatus.status,
          detail: aiStatus.detail,
        },
        weather: {
          name: 'OpenWeatherMap',
          configured: weatherStatus.configured,
          available: weatherStatus.available,
          verified: weatherStatus.verified,
          status: weatherStatus.status,
          detail: weatherStatus.detail,
        },
        geocoding: {
          name: 'Location Geocoding',
          configured: flags.googleGeocoding || weatherStatus.configured,
          available: flags.googleGeocoding || weatherStatus.available,
          verified: weatherStatus.verified,
          provider: flags.googleGeocoding
            ? 'Google Geocoding API'
            : 'OpenWeatherMap Geocoding API',
          status: flags.googleGeocoding
            ? 'operational'
            : weatherStatus.status,
          detail: flags.googleGeocoding
            ? 'Google Geocoding API configured'
            : weatherStatus.verified
              ? 'Verified via OpenWeatherMap Geocoding API'
              : weatherStatus.detail,
        },
        storage: {
          name: 'Image Storage',
          configured: flags.cloudinary,
          available: true,
          verified: true,
          provider: flags.cloudinary
            ? 'Cloudinary'
            : process.env.VERCEL
              ? 'Ephemeral serverless processing (configure Cloudinary for persistent media)'
              : 'Local temporary storage (30-day retention)',
          status: flags.cloudinary ? 'operational' : 'fallback_active',
          detail: flags.cloudinary
            ? 'Cloudinary cloud storage active'
            : process.env.VERCEL
              ? 'Serverless temporary image processing active; scan metadata saved to MongoDB'
              : 'Local disk storage fallback active (30-day retention)',
        },
      },
    },
  });
}

export function getSupportedCrops(req, res) {
  return sendSuccess(res, {
    code: 'CROP_CATALOG',
    message: 'Supported crop catalog and configurable risk metadata',
    data: {
      crops: CROP_CATALOG,
      riskRules: CROP_RISK_RULES,
    },
  });
}
