import axios from 'axios';
import crypto from 'crypto';
import { env } from '../config/env.js';
import { getCropConfig } from '../config/crops.js';
import { geminiStructuredScanSchema } from '../validators/scanValidators.js';
import { AppError } from '../utilities/AppError.js';
import { MESSAGE_CODES } from '../utilities/messageCodes.js';
import { sanitizeUntrustedText, wrapUntrustedField } from '../utilities/promptSafety.js';
import {
  LANGUAGE_LABELS,
  SCAN_RESPONSE_JSON_SCHEMA,
  buildScanSystemInstruction,
  buildAssistantSystemInstruction,
} from './geminiService.js';

const OPENAI_STATUS_TTL_MS = 5 * 60 * 1000;
const SCAN_CACHE_TTL_MS = 10 * 60 * 1000;

const scanCache = new Map();
let statusCache = null;

// OpenAI strict structured outputs require additionalProperties:false on every object.
const STRICT_SCAN_SCHEMA = { ...SCAN_RESPONSE_JSON_SCHEMA, additionalProperties: false };

const OUTPUT_LIMITS_INSTRUCTION = [
  'OUTPUT LIMITS (the response is rejected if violated):',
  '- suspectedCondition must never be empty; for a healthy-looking flower write "No visible issue detected"; if screeningStatus is uncertain or retake_needed write "Unable to assess from this photo".',
  '- analysisLimitations must be a full sentence of at least 10 characters.',
  '- Maximum items: observedSymptoms 8, possibleCauses 6, alternativeExplanations 6, immediateSafeActions 6, preventiveGuidance 6, followUpQuestions 5. Empty arrays are allowed.',
  '- Keep every list item under 300 characters.',
].join('\n');

function authHeaders() {
  return { Authorization: `Bearer ${env.OPENAI_API_KEY}` };
}

function cancelledError() {
  return new AppError('Request cancelled by user.', { statusCode: 499, code: 'REQUEST_CANCELLED' });
}

export function mapOpenAiHttpError(err) {
  if (err instanceof AppError) return err;
  const status = err?.response?.status;
  const apiMsg = String(err?.response?.data?.error?.message || err?.message || '').trim();

  if (err?.code === 'ERR_CANCELED') return cancelledError();
  if (err?.code === 'ECONNABORTED' || err?.name === 'AbortError') {
    return new AppError('OpenAI request timed out. Please retry.', {
      statusCode: 504,
      code: MESSAGE_CODES.SERVICE_TIMEOUT,
    });
  }
  if (status === 401) {
    return new AppError('OpenAI API key is invalid or unauthorized (401).', {
      statusCode: 503,
      code: MESSAGE_CODES.SERVICE_GEMINI_NOT_CONFIGURED,
    });
  }
  if (status === 429) {
    const quota = /quota|billing|credit/i.test(apiMsg);
    return new AppError(
      quota
        ? 'OpenAI account has no remaining credit or quota. Check billing at platform.openai.com.'
        : 'OpenAI rate limit reached. Please wait briefly and try again.',
      {
        statusCode: quota ? 503 : 429,
        code: quota ? MESSAGE_CODES.SERVICE_GEMINI_NOT_CONFIGURED : MESSAGE_CODES.SERVICE_RATE_LIMITED,
      }
    );
  }
  if (status === 404) {
    return new AppError(`OpenAI model "${env.OPENAI_MODEL}" was not found for this API key.`, {
      statusCode: 503,
      code: MESSAGE_CODES.SERVICE_GEMINI_NOT_CONFIGURED,
    });
  }
  if (status >= 500) {
    return new AppError(`OpenAI returned a temporary server error (${status}).`, {
      statusCode: 502,
      code: 'AI_PROVIDER_ERROR',
    });
  }
  return new AppError(apiMsg || 'OpenAI request failed.', {
    statusCode: status && status >= 400 && status < 500 ? status : 502,
    code: 'AI_PROVIDER_ERROR',
  });
}

async function withRetry(fn, { maxRetries = 1, signal } = {}) {
  let attempt = 0;
  while (attempt <= maxRetries) {
    if (signal?.aborted) throw cancelledError();
    try {
      return await fn();
    } catch (err) {
      const status = err?.response?.status;
      const transient = status === 502 || status === 503 || status === 504 || err?.code === 'ECONNABORTED';
      if (attempt < maxRetries && transient && !signal?.aborted) {
        attempt += 1;
        await new Promise((r) => setTimeout(r, 1200 * attempt));
        continue;
      }
      throw mapOpenAiHttpError(err);
    }
  }
}

export async function getOpenAiStatus({ forceRefresh = false } = {}) {
  const base = {
    provider: 'OpenAI',
    modelIdentifier: env.OPENAI_MODEL,
    visionSupported: true,
  };

  if (!env.OPENAI_API_KEY) {
    return {
      ...base,
      configured: false,
      available: false,
      verified: false,
      status: 'configuration_required',
      detail: 'Awaiting OPENAI_API_KEY in backend/.env',
    };
  }

  if (!forceRefresh && statusCache && Date.now() - statusCache.checkedAt < OPENAI_STATUS_TTL_MS) {
    return statusCache.result;
  }

  let result;
  try {
    await axios.get(`${env.OPENAI_BASE_URL}/models/${encodeURIComponent(env.OPENAI_MODEL)}`, {
      headers: authHeaders(),
      timeout: 8000,
    });
    result = {
      ...base,
      configured: true,
      available: true,
      verified: true,
      status: 'operational',
      detail: `Verified OpenAI model "${env.OPENAI_MODEL}"`,
    };
  } catch (err) {
    const httpStatus = err?.response?.status;
    result = {
      ...base,
      configured: true,
      available: false,
      verified: false,
      visionSupported: false,
      status: httpStatus === 401 || httpStatus === 404 ? 'connection_failed' : 'unavailable',
      detail:
        httpStatus === 401
          ? 'OpenAI API key was rejected (401).'
          : httpStatus === 404
            ? `OpenAI model "${env.OPENAI_MODEL}" was not found for this API key. Set OPENAI_MODEL to an available vision model such as gpt-4o-mini.`
            : 'Unable to reach the OpenAI API right now.',
    };
  }

  statusCache = { checkedAt: Date.now(), result };
  return result;
}

async function requireOpenAi() {
  const status = await getOpenAiStatus();
  if (!status.configured) {
    throw new AppError('OpenAI API key is not configured on the server.', {
      statusCode: 503,
      code: MESSAGE_CODES.SERVICE_GEMINI_NOT_CONFIGURED,
    });
  }
  if (!status.available) {
    throw new AppError(status.detail, {
      statusCode: 503,
      code: MESSAGE_CODES.SERVICE_GEMINI_NOT_CONFIGURED,
    });
  }
  return env.OPENAI_MODEL;
}

function chatCompletion(body, { timeout, signal, stream = false }) {
  return axios.post(
    `${env.OPENAI_BASE_URL}/chat/completions`,
    { model: env.OPENAI_MODEL, ...body },
    {
      headers: authHeaders(),
      timeout,
      signal,
      ...(stream ? { responseType: 'stream' } : {}),
    }
  );
}

function parseJsonContent(resp, emptyMessage) {
  const rawText = resp.data?.choices?.[0]?.message?.content;
  if (!rawText) {
    throw new AppError(emptyMessage, { statusCode: 502, code: 'AI_INVALID_RESPONSE' });
  }
  try {
    return JSON.parse(rawText);
  } catch {
    throw new AppError('OpenAI response could not be parsed as valid JSON.', {
      statusCode: 502,
      code: 'AI_INVALID_RESPONSE',
    });
  }
}

export async function analyzeFlowerImageWithOpenAI({
  buffer,
  mimeType,
  metadata,
  weatherContextText = '',
  signal,
}) {
  const modelIdentifier = await requireOpenAi();
  const cropConfig = getCropConfig(metadata.crop);
  const start = Date.now();

  const cacheKey = crypto
    .createHash('sha256')
    .update(
      JSON.stringify({
        imageHash: crypto.createHash('sha256').update(buffer).digest('hex'),
        crop: metadata.crop,
        floweringStage: metadata.floweringStage,
        language: metadata.language,
        obs: sanitizeUntrustedText(metadata.farmerObservations, 300),
        model: modelIdentifier,
      })
    )
    .digest('hex');

  const cached = scanCache.get(cacheKey);
  if (cached && Date.now() - cached.createdAt < SCAN_CACHE_TTL_MS) {
    return { ...cached.payload, elapsedMs: Date.now() - start, cached: true };
  }

  const promptText = [
    'Analyze the attached flower image for early visible symptom screening.',
    `Crop: ${cropConfig.id} (${cropConfig.scientificName})`,
    `Flowering stage: ${metadata.floweringStage}`,
    wrapUntrustedField('cropVariety', metadata.cropVariety, 100),
    wrapUntrustedField('symptomDuration', metadata.symptomDuration, 100),
    wrapUntrustedField('locationName', metadata.locationName, 140),
    wrapUntrustedField('farmerObservations', metadata.farmerObservations, 600),
    weatherContextText
      ? `Environmental weather snapshot near location: ${weatherContextText}`
      : 'Environmental weather snapshot: Not provided.',
  ].join('\n');

  const resp = await withRetry(
    () =>
      chatCompletion(
        {
          messages: [
            {
              role: 'system',
              content: `${buildScanSystemInstruction(metadata.language, cropConfig)}\n${OUTPUT_LIMITS_INSTRUCTION}`,
            },
            {
              role: 'user',
              content: [
                { type: 'text', text: promptText },
                {
                  type: 'image_url',
                  image_url: { url: `data:${mimeType};base64,${buffer.toString('base64')}` },
                },
              ],
            },
          ],
          response_format: {
            type: 'json_schema',
            json_schema: { name: 'flower_scan_report', strict: true, schema: STRICT_SCAN_SCHEMA },
          },
          max_completion_tokens: 3000,
          store: false,
        },
        { timeout: 45000, signal }
      ),
    { maxRetries: 1, signal }
  );

  const parsedJson = parseJsonContent(resp, 'OpenAI returned an empty analysis response.');
  const validated = geminiStructuredScanSchema.safeParse(parsedJson);
  if (!validated.success) {
    throw new AppError('AI response failed structured schema validation.', {
      statusCode: 502,
      code: 'AI_INVALID_RESPONSE',
      details: validated.error.issues,
    });
  }

  const result = {
    ...validated.data,
    modelIdentifier: `openai:${modelIdentifier}`,
    language: metadata.language,
    generatedAt: new Date().toISOString(),
    elapsedMs: Date.now() - start,
    cached: false,
  };
  scanCache.set(cacheKey, { createdAt: Date.now(), payload: result });
  return result;
}

export async function translateScanNarrativeWithOpenAI({ scan, targetLanguage }) {
  await requireOpenAi();
  const targetLabel = LANGUAGE_LABELS[targetLanguage] || LANGUAGE_LABELS.en;

  const translatablePayload = {
    suspectedCondition: scan.suspectedCondition,
    observedSymptoms: scan.observedSymptoms,
    possibleCauses: scan.possibleCauses,
    alternativeExplanations: scan.alternativeExplanations,
    weatherRiskContext: scan.weatherRiskContext,
    immediateSafeActions: scan.immediateSafeActions,
    preventiveGuidance: scan.preventiveGuidance,
    followUpQuestions: scan.followUpQuestions,
    analysisLimitations: scan.analysisLimitations,
  };

  const stringArray = { type: 'array', items: { type: 'string' } };
  const schema = {
    type: 'object',
    properties: {
      suspectedCondition: { type: 'string' },
      observedSymptoms: stringArray,
      possibleCauses: stringArray,
      alternativeExplanations: stringArray,
      weatherRiskContext: { type: 'string' },
      immediateSafeActions: stringArray,
      preventiveGuidance: stringArray,
      followUpQuestions: stringArray,
      analysisLimitations: { type: 'string' },
    },
    required: Object.keys(translatablePayload),
    additionalProperties: false,
  };

  const resp = await withRetry(
    () =>
      chatCompletion(
        {
          messages: [
            {
              role: 'system',
              content: `Translate this agricultural flower screening report faithfully into ${targetLabel}. Preserve exact scientific meaning, uncertainty, and safety caveats without adding new medical/diagnostic claims or changing severity.`,
            },
            { role: 'user', content: JSON.stringify(translatablePayload) },
          ],
          response_format: {
            type: 'json_schema',
            json_schema: { name: 'translated_scan_report', strict: true, schema },
          },
          max_completion_tokens: 3000,
          store: false,
        },
        { timeout: 30000 }
      ),
    { maxRetries: 1 }
  );

  return parseJsonContent(resp, 'OpenAI returned an empty translation response.');
}

function buildAssistantMessages({ message, language, history, scanContextSummary }) {
  return [
    { role: 'system', content: buildAssistantSystemInstruction(language, scanContextSummary) },
    ...history.slice(-10).map((m) => ({
      role: m.role === 'user' ? 'user' : 'assistant',
      content: sanitizeUntrustedText(m.content, 1000),
    })),
    { role: 'user', content: wrapUntrustedField('farmerQuestion', message, 2000) },
  ];
}

export async function askAssistantWithOpenAI({
  message,
  language,
  history = [],
  scanContextSummary = '',
  signal,
}) {
  const modelIdentifier = await requireOpenAi();

  const resp = await withRetry(
    () =>
      chatCompletion(
        {
          messages: buildAssistantMessages({ message, language, history, scanContextSummary }),
          max_completion_tokens: 2000,
          store: false,
        },
        { timeout: 30000, signal }
      ),
    { maxRetries: 1, signal }
  );

  return {
    reply: resp.data?.choices?.[0]?.message?.content || '',
    modelIdentifier: `openai:${modelIdentifier}`,
  };
}

export async function streamAssistantWithOpenAI({
  message,
  language,
  history = [],
  scanContextSummary = '',
  onDelta,
  signal,
}) {
  const modelIdentifier = await requireOpenAi();

  const resp = await withRetry(
    () =>
      chatCompletion(
        {
          messages: buildAssistantMessages({ message, language, history, scanContextSummary }),
          max_completion_tokens: 2000,
          stream: true,
          store: false,
        },
        { timeout: 30000, signal, stream: true }
      ),
    { maxRetries: 0, signal }
  );

  let fullText = '';
  let leftover = '';

  for await (const chunk of resp.data) {
    if (signal?.aborted) break;
    leftover += chunk.toString('utf8');
    const lines = leftover.split('\n');
    leftover = lines.pop() || '';
    for (const line of lines) {
      const trimmed = line.trim();
      if (!trimmed.startsWith('data:')) continue;
      const payload = trimmed.slice(5).trim();
      if (!payload || payload === '[DONE]') continue;
      try {
        const delta = JSON.parse(payload)?.choices?.[0]?.delta?.content;
        if (delta) {
          fullText += delta;
          if (onDelta) onDelta(delta);
        }
      } catch {
        // Ignore partial SSE line
      }
    }
  }

  return { reply: fullText, modelIdentifier: `openai:${modelIdentifier}` };
}
