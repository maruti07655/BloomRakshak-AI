import mongoose from 'mongoose';
import axios from 'axios';
import { env } from './env.js';

let dbState = {
  connected: false,
  configured: Boolean(env.MONGODB_URI || env.MONGODB_DIRECT_URI),
  lastError: null,
  lastAttemptAt: null,
  connectionMode: null,
};

function sanitizeDbErrorMessage(message) {
  return String(message || 'Database connection failed').replace(
    /mongodb(\+srv)?:\/\/[^@\s]+@/gi,
    'mongodb$1://<redacted>@'
  );
}

function isSrvDnsError(err) {
  const msg = String(err?.message || '');
  return (
    /querySrv/i.test(msg) ||
    /ECONNREFUSED.*_mongodb\._tcp/i.test(msg) ||
    /ESERVFAIL/i.test(msg) ||
    /ETIMEOUT.*_mongodb\._tcp/i.test(msg)
  );
}

async function queryDnsOverHttps(name, type) {
  const endpoints = [
    { url: 'https://dns.google/resolve', headers: {} },
    { url: 'https://cloudflare-dns.com/dns-query', headers: { Accept: 'application/dns-json' } },
  ];

  for (const ep of endpoints) {
    try {
      const resp = await axios.get(ep.url, {
        params: { name, type },
        headers: ep.headers,
        timeout: 6000,
      });
      if (resp.data?.Status === 0 && Array.isArray(resp.data?.Answer) && resp.data.Answer.length > 0) {
        return resp.data.Answer;
      }
    } catch {
      // Try next DoH resolver
    }
  }
  return [];
}

/**
 * Resolves a mongodb+srv:// URI via DNS-over-HTTPS when the host's UDP DNS stub
 * refuses SRV queries (e.g. Windows querySrv ECONNREFUSED), preserving TLS and auth params.
 */
export async function resolveSrvToStandardUri(srvUri) {
  const parsed = new URL(srvUri);
  if (parsed.protocol !== 'mongodb+srv:') return srvUri;

  const srvName = `_mongodb._tcp.${parsed.hostname}`;
  const [srvAnswers, txtAnswers] = await Promise.all([
    queryDnsOverHttps(srvName, 'SRV'),
    queryDnsOverHttps(parsed.hostname, 'TXT'),
  ]);

  const seeds = srvAnswers
    .map((ans) => {
      const parts = String(ans.data || '').trim().split(/\s+/);
      if (parts.length < 4) return null;
      const port = Number(parts[2]) || 27017;
      const host = parts[3].replace(/\.$/, '');
      return `${host}:${port}`;
    })
    .filter(Boolean);

  if (seeds.length === 0) {
    throw new Error(`Unable to resolve SRV records for ${parsed.hostname} via DNS-over-HTTPS.`);
  }

  const params = new URLSearchParams(parsed.searchParams);
  for (const txt of txtAnswers) {
    const cleaned = String(txt.data || '').replace(/^"|"$/g, '');
    const txtParams = new URLSearchParams(cleaned);
    for (const [k, v] of txtParams.entries()) {
      if (!params.has(k)) params.set(k, v);
    }
  }
  if (!params.has('tls') && !params.has('ssl')) {
    params.set('tls', 'true');
  }
  if (!params.has('retryWrites')) {
    params.set('retryWrites', 'true');
  }

  const authPart = parsed.username
    ? `${encodeURIComponent(decodeURIComponent(parsed.username))}:${encodeURIComponent(decodeURIComponent(parsed.password))}@`
    : '';
  const pathPart = parsed.pathname && parsed.pathname !== '/' ? parsed.pathname : '/';
  return `mongodb://${authPart}${seeds.join(',')}${pathPart}?${params.toString()}`;
}

function getConnectOptions(uri) {
  const afterProtocol = String(uri || '').replace(/^mongodb(\+srv)?:\/\/([^@]+@)?/i, '');
  const slashIdx = afterProtocol.indexOf('/');
  const pathAndQuery = slashIdx >= 0 ? afterProtocol.slice(slashIdx + 1) : '';
  const dbPath = pathAndQuery.split('?')[0].trim();
  return {
    serverSelectionTimeoutMS: 8000,
    ...(dbPath ? {} : { dbName: env.MONGODB_DB_NAME || 'bloomrakshak' }),
  };
}

async function tryConnectUri(uri) {
  if (mongoose.connection.readyState !== 0) {
    await mongoose.disconnect().catch(() => {});
  }
  await mongoose.connect(uri, getConnectOptions(uri));
}

export async function connectDatabase({ maxRetries = 2 } = {}) {
  const primaryUri = env.MONGODB_DIRECT_URI || env.MONGODB_URI;
  dbState.configured = Boolean(primaryUri);
  dbState.lastAttemptAt = new Date().toISOString();

  if (!primaryUri) {
    dbState.connected = false;
    dbState.lastError = 'MONGODB_URI is not configured';
    dbState.connectionMode = null;
    return dbState;
  }

  mongoose.set('strictQuery', true);
  let lastErr = null;

  for (let attempt = 1; attempt <= maxRetries; attempt += 1) {
    try {
      await tryConnectUri(primaryUri);
      dbState.connected = mongoose.connection.readyState === 1;
      dbState.lastError = null;
      dbState.connectionMode = primaryUri.startsWith('mongodb+srv://') ? 'srv' : 'standard';
      return dbState;
    } catch (err) {
      lastErr = err;
      if (primaryUri.startsWith('mongodb+srv://') && isSrvDnsError(err)) {
        try {
          const standardUri = await resolveSrvToStandardUri(primaryUri);
          await tryConnectUri(standardUri);
          dbState.connected = mongoose.connection.readyState === 1;
          dbState.lastError = null;
          dbState.connectionMode = 'standard_doh_fallback';
          return dbState;
        } catch (fallbackErr) {
          lastErr = fallbackErr;
        }
      }
      if (attempt < maxRetries) {
        await new Promise((r) => setTimeout(r, 1200 * attempt));
      }
    }
  }

  dbState.connected = false;
  dbState.lastError = sanitizeDbErrorMessage(lastErr?.message);
  dbState.connectionMode = null;
  return dbState;
}

export function getDatabaseStatus() {
  const readyState = mongoose.connection.readyState;
  return {
    configured: Boolean(env.MONGODB_URI || env.MONGODB_DIRECT_URI),
    connected: readyState === 1,
    readyState,
    connectionMode: dbState.connectionMode,
    lastAttemptAt: dbState.lastAttemptAt,
    lastError: readyState === 1 ? null : dbState.lastError,
  };
}

export function isDatabaseConnected() {
  return mongoose.connection.readyState === 1;
}

let pendingConnectPromise = null;

export async function ensureDatabaseConnected() {
  if (isDatabaseConnected()) {
    return getDatabaseStatus();
  }
  if (!pendingConnectPromise) {
    pendingConnectPromise = connectDatabase({ maxRetries: 2 }).finally(() => {
      pendingConnectPromise = null;
    });
  }
  return pendingConnectPromise;
}
