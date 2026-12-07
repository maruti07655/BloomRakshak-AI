import axios from 'axios';
import { env } from '../config/env.js';
import { getCropConfig } from '../config/crops.js';
import { geminiStructuredScanSchema } from '../validators/scanValidators.js';
import { AppError } from '../utilities/AppError.js';
import { MESSAGE_CODES } from '../utilities/messageCodes.js';
import { sanitizeUntrustedText, wrapUntrustedField } from '../utilities/promptSafety.js';
import { SCAN_RESPONSE_JSON_SCHEMA } from './geminiService.js';

const OLLAMA_STATUS_TTL_MS = 5 * 60 * 1000;
const PREFERRED_CLOUD_VISION_MODELS = [
  'gemma4:31b',
  'glm-5.3-flash',
  'kimi-k2.6',
  'mimo-v2.6-flash',
  'mistral-large-4',
];
const PREFERRED_CLOUD_CHAT_MODELS = [
  'glm-5.3-flash',
  'gemma4:31b',
  'mimo-v2.6-flash',
  'gpt-oss:20b',
];
const PREFERRED_LOCAL_VISION_KEYWORDS = /vision|llava|gemma3|gemma4|qwen2\.5vl|minicpm-v|moondream/i;

const statusCacheByMode = new Map();

export function isVisionCapableShowResponse(showData) {
  const capabilities = Array.isArray(showData?.capabilities) ? showData.capabilities : [];
  if (capabilities.includes('vision')) return true;

  const families = Array.isArray(showData?.details?.families) ? showData.details.families : [];
  if (families.some((f) => /clip|mllama|vision|gemma3|gemma4/i.test(String(f)))) return true;

  const modelInfoKeys = Object.keys(showData?.model_info || {});
  if (modelInfoKeys.some((k) => /\.vision\.|projector/i.test(k))) return true;

  return false;
}

function buildAuthHeaders(apiKey) {
  return apiKey ? { Authorization: `Bearer ${apiKey}` } : {};
}

export function mapOllamaHttpError(err, mode = 'cloud') {
  if (err instanceof AppError) return err;
  const status = err?.response?.status;
  const apiMsg = String(err?.response?.data?.error || err?.message || '').trim();
  const providerLabel = mode === 'cloud' ? 'Ollama Cloud' : 'Local Ollama';

  if (err?.code === 'ECONNABORTED' || err?.name === 'AbortError' || err?.code === 'ERR_CANCELED') {
    if (err?.code === 'ERR_CANCELED') {
      return new AppError('Request cancelled by user.', {
        statusCode: 499,
        code: 'REQUEST_CANCELLED',
      });
    }
    return new AppError(`${providerLabel} request timed out. Please retry.`, {
      statusCode: 504,
      code: MESSAGE_CODES.SERVICE_TIMEOUT,
    });
  }

  if (status === 401) {
    return new AppError(`${providerLabel} API key is invalid or unauthorized (401).`, {
      statusCode: 503,
      code: MESSAGE_CODES.SERVICE_GEMINI_NOT_CONFIGURED,
    });
  }
  if (status === 402) {
    return new AppError(
      `${providerLabel} account requires usage credits or an active plan before running inference (402).`,
      {
        statusCode: 503,
        code: MESSAGE_CODES.SERVICE_GEMINI_NOT_CONFIGURED,
      }
    );
  }
  if (status === 403) {
    return new AppError(`${providerLabel} rejected the request (403 Forbidden).`, {
      statusCode: 503,
      code: MESSAGE_CODES.SERVICE_GEMINI_NOT_CONFIGURED,
    });
  }
  if (status === 429) {
    return new AppError(`${providerLabel} rate limit reached. Please wait briefly and try again.`, {
      statusCode: 429,
      code: MESSAGE_CODES.SERVICE_RATE_LIMITED,
    });
  }
  if (status >= 500) {
    return new AppError(`${providerLabel} returned a temporary server error (${status}).`, {
      statusCode: 502,
      code: 'AI_PROVIDER_ERROR',
    });
  }

  return new AppError(apiMsg || `${providerLabel} request failed.`, {
    statusCode: status && status >= 400 && status < 500 ? status : 502,
    code: 'AI_PROVIDER_ERROR',
  });
}

async function withOllamaRetry(fn, { maxRetries = 1, mode = 'cloud', signal } = {}) {
  let attempt = 0;
  while (attempt <= maxRetries) {
    if (signal?.aborted) {
      throw new AppError('Request cancelled by user.', {
        statusCode: 499,
        code: 'REQUEST_CANCELLED',
      });
    }
    try {
      return await fn();
    } catch (err) {
      const status = err?.response?.status;
      const isTransient =
        status === 429 || status === 502 || status === 503 || status === 504 || err?.code === 'ECONNABORTED';
      if (attempt < maxRetries && isTransient && !signal?.aborted) {
        attempt += 1;
        await new Promise((r) => setTimeout(r, 1000 * attempt));
        continue;
      }
      throw mapOllamaHttpError(err, mode);
    }
  }
}

async function inspectOllamaEndpoint({ baseUrl, apiKey, mode, forceRefresh = false }) {
  const cacheKey = `${mode}:${baseUrl}:${apiKey ? 'auth' : 'noauth'}`;
  const cached = statusCacheByMode.get(cacheKey);
  if (!forceRefresh && cached && Date.now() - cached.checkedAt < OLLAMA_STATUS_TTL_MS) {
    return cached.result;
  }

  if (mode === 'cloud' && !apiKey) {
    const result = {
      mode: 'cloud',
      baseUrl,
      configured: false,
      available: false,
      verified: false,
      visionSupported: false,
      inferenceEligible: false,
      visionModel: null,
      chatModel: null,
      modelIdentifier: null,
      status: 'configuration_required',
      detail: 'Awaiting OLLAMA_API_KEY in backend/.env',
    };
    statusCacheByMode.set(cacheKey, { checkedAt: Date.now(), result });
    return result;
  }

  const headers = buildAuthHeaders(apiKey);

  try {
    const tagsResp = await axios.get(`${baseUrl}/api/tags`, { headers, timeout: 6000 });
    const models = Array.isArray(tagsResp.data?.models) ? tagsResp.data.models : [];
    const modelNames = models.map((m) => m.name || m.model).filter(Boolean);

    if (modelNames.length === 0) {
      const result = {
        mode,
        baseUrl,
        configured: true,
        available: false,
        verified: false,
        visionSupported: false,
        inferenceEligible: false,
        visionModel: null,
        chatModel: null,
        modelIdentifier: null,
        status: 'unavailable',
        detail: `${mode === 'cloud' ? 'Ollama Cloud' : 'Local Ollama'} returned zero available models.`,
      };
      statusCacheByMode.set(cacheKey, { checkedAt: Date.now(), result });
      return result;
    }

    const requestedVision = env.OLLAMA_VISION_MODEL || env.OLLAMA_MODEL;
    const requestedChat = env.OLLAMA_CHAT_MODEL || env.OLLAMA_MODEL;

    const visionCandidates = requestedVision
      ? [requestedVision]
      : mode === 'cloud'
        ? [
            ...PREFERRED_CLOUD_VISION_MODELS.filter((m) => modelNames.includes(m)),
            ...modelNames.filter((m) => !PREFERRED_CLOUD_VISION_MODELS.includes(m)),
          ]
        : [...modelNames].sort((a, b) => {
            const sa = PREFERRED_LOCAL_VISION_KEYWORDS.test(a) ? 0 : 1;
            const sb = PREFERRED_LOCAL_VISION_KEYWORDS.test(b) ? 0 : 1;
            return sa - sb;
          });

    let verifiedVisionModel = null;
    for (const candidate of visionCandidates.slice(0, 6)) {
      if (!modelNames.includes(candidate)) continue;
      try {
        const showResp = await axios.post(
          `${baseUrl}/api/show`,
          { model: candidate },
          { headers, timeout: 4500 }
        );
        if (isVisionCapableShowResponse(showResp.data)) {
          verifiedVisionModel = candidate;
          break;
        }
      } catch {
        // Check next candidate
      }
    }

    const chatCandidates = requestedChat
      ? [requestedChat]
      : mode === 'cloud'
        ? [...PREFERRED_CLOUD_CHAT_MODELS.filter((m) => modelNames.includes(m)), ...modelNames]
        : modelNames;
    const verifiedChatModel = chatCandidates.find((c) => modelNames.includes(c)) || verifiedVisionModel || null;

    if (!verifiedVisionModel && !verifiedChatModel) {
      const result = {
        mode,
        baseUrl,
        configured: true,
        available: false,
        verified: false,
        visionSupported: false,
        inferenceEligible: false,
        visionModel: null,
        chatModel: null,
        modelIdentifier: null,
        status: 'unavailable',
        detail: 'Configured Ollama models were not found in /api/tags.',
      };
      statusCacheByMode.set(cacheKey, { checkedAt: Date.now(), result });
      return result;
    }

    // For Ollama Cloud, verify inference eligibility with a minimal 1-token chat check
    // so 402 billing/credits or 401/403 restrictions are never falsely marked operational.
    let inferenceEligible = true;
    let inferenceDetail = '';
    if (mode === 'cloud') {
      const probeModel = verifiedChatModel || verifiedVisionModel;
      try {
        await axios.post(
          `${baseUrl}/api/chat`,
          {
            model: probeModel,
            stream: false,
            think: false,
            messages: [{ role: 'user', content: 'ping' }],
            options: { num_predict: 1 },
          },
          { headers, timeout: 8000 }
        );
      } catch (probeErr) {
        const pStatus = probeErr?.response?.status;
        if (pStatus === 402 || pStatus === 401 || pStatus === 403) {
          inferenceEligible = false;
          inferenceDetail =
            pStatus === 402
              ? `Ollama Cloud authenticated (${modelNames.length} models listed; vision: ${
                  verifiedVisionModel || 'none'
                }), but inference requires usage credits or a paid plan (HTTP 402).`
              : `Ollama Cloud rejected inference request (HTTP ${pStatus}).`;
        }
      }
    }

    const visionSupported = Boolean(verifiedVisionModel);
    const operational = inferenceEligible && Boolean(verifiedVisionModel || verifiedChatModel);
    const result = {
      mode,
      baseUrl,
      configured: true,
      available: operational,
      verified: operational && visionSupported,
      visionSupported,
      inferenceEligible,
      visionModel: verifiedVisionModel,
      chatModel: verifiedChatModel,
      modelIdentifier: verifiedVisionModel || verifiedChatModel,
      status: operational ? 'operational' : inferenceEligible ? 'unavailable' : 'connection_failed',
      detail:
        inferenceDetail ||
        (verifiedVisionModel
          ? `Verified ${mode === 'cloud' ? 'Ollama Cloud' : 'Local Ollama'} vision (${verifiedVisionModel}) & chat (${verifiedChatModel})`
          : `Model "${verifiedChatModel}" verified for chat, but no vision-capable image model is verified.`),
    };
    statusCacheByMode.set(cacheKey, { checkedAt: Date.now(), result });
    return result;
  } catch (err) {
    const httpStatus = err?.response?.status;
    const result = {
      mode,
      baseUrl,
      configured: Boolean(apiKey || mode === 'local'),
      available: false,
      verified: false,
      visionSupported: false,
      inferenceEligible: false,
      visionModel: null,
      chatModel: null,
      modelIdentifier: null,
      status: httpStatus === 401 || httpStatus === 403 || httpStatus === 402 ? 'connection_failed' : 'unavailable',
      detail:
        httpStatus === 401 || httpStatus === 403
          ? 'Ollama Cloud API key was rejected.'
          : mode === 'cloud'
            ? `Unable to reach Ollama Cloud at ${baseUrl}.`
            : `Local Ollama server unreachable at ${baseUrl}.`,
    };
    statusCacheByMode.set(cacheKey, { checkedAt: Date.now(), result });
    return result;
  }
}

export async function getOllamaCloudStatus({ forceRefresh = false } = {}) {
  return inspectOllamaEndpoint({
    baseUrl: env.OLLAMA_BASE_URL || 'https://ollama.com',
    apiKey: env.OLLAMA_API_KEY,
    mode: 'cloud',
    forceRefresh,
  });
}

export async function getLocalOllamaStatus({ forceRefresh = false } = {}) {
  if (env.IS_VERCEL) {
    return {
      mode: 'local',
      baseUrl: env.OLLAMA_LOCAL_BASE_URL,
      configured: false,
      available: false,
      verified: false,
      visionSupported: false,
      inferenceEligible: false,
      visionModel: null,
      chatModel: null,
      modelIdentifier: null,
      status: 'unavailable',
      detail: 'Local Ollama is disabled in Vercel serverless environments.',
    };
  }
  return inspectOllamaEndpoint({
    baseUrl: env.OLLAMA_LOCAL_BASE_URL,
    apiKey: '',
    mode: 'local',
    forceRefresh,
  });
}

export async function getOllamaStatus({ forceRefresh = false } = {}) {
  if (env.OLLAMA_API_KEY) {
    const cloud = await getOllamaCloudStatus({ forceRefresh });
    if (cloud.available) return cloud;
    const local = await getLocalOllamaStatus({ forceRefresh });
    if (local.available) return local;
    return cloud;
  }
  return getLocalOllamaStatus({ forceRefresh });
}

function resolveTargetEndpoint(status) {
  return {
    baseUrl: status.baseUrl,
    headers: buildAuthHeaders(status.mode === 'cloud' ? env.OLLAMA_API_KEY : ''),
    mode: status.mode,
  };
}

export async function analyzeFlowerImageWithOllama({
  buffer,
  metadata,
  weatherContextText = '',
  signal,
}) {
  const status = await getOllamaStatus();
  if (!status.visionSupported || !status.visionModel) {
    throw new AppError(
      status.detail || 'No verified Ollama vision-capable model is available for image screening.',
      {
        statusCode: 503,
        code: MESSAGE_CODES.SERVICE_GEMINI_NOT_CONFIGURED,
      }
    );
  }
  if (!status.inferenceEligible) {
    throw new AppError(status.detail, {
      statusCode: 503,
      code: MESSAGE_CODES.SERVICE_GEMINI_NOT_CONFIGURED,
    });
  }

  const { baseUrl, headers, mode } = resolveTargetEndpoint(status);
  const cropConfig = getCropConfig(metadata.crop);
  const start = Date.now();

  const promptText = [
    'Analyze this flower photograph for early visible symptom screening and return strict JSON matching the schema.',
    `Crop: ${cropConfig.id} (${cropConfig.scientificName}), coverageTier: ${cropConfig.coverageTier}`,
    `Flowering stage: ${metadata.floweringStage}`,
    `Target language code: ${metadata.language}`,
    wrapUntrustedField('cropVariety', metadata.cropVariety, 100),
    wrapUntrustedField('symptomDuration', metadata.symptomDuration, 100),
    wrapUntrustedField('locationName', metadata.locationName, 140),
    wrapUntrustedField('farmerObservations', metadata.farmerObservations, 600),
    weatherContextText
      ? `Environmental weather snapshot: ${weatherContextText}`
      : 'Environmental weather snapshot: Not provided.',
    'Do not fabricate confidence percentages or prescribe banned pesticides. Recommend expert verification when uncertain.',
  ].join('\n');

  const resp = await withOllamaRetry(
    () =>
      axios.post(
        `${baseUrl}/api/chat`,
        {
          model: status.visionModel,
          stream: false,
          think: false,
          format: SCAN_RESPONSE_JSON_SCHEMA,
          messages: [
            {
              role: 'system',
              content:
                'You are BloomRakshak AI, a cautious horticultural flower health screening assistant. Always respond with valid JSON matching the requested schema.',
            },
            {
              role: 'user',
              content: promptText,
              images: [buffer.toString('base64')],
            },
          ],
          options: { temperature: 0.2 },
        },
        { headers, timeout: 35000, signal }
      ),
    { maxRetries: 1, mode, signal }
  );

  const rawText = resp.data?.message?.content;
  if (!rawText) {
    throw new AppError('AI vision model returned an empty response.', {
      statusCode: 502,
      code: 'AI_INVALID_RESPONSE',
    });
  }

  let parsedJson;
  try {
    parsedJson = JSON.parse(rawText);
  } catch {
    throw new AppError('AI vision model response could not be parsed as valid JSON.', {
      statusCode: 502,
      code: 'AI_INVALID_RESPONSE',
    });
  }

  const validated = geminiStructuredScanSchema.safeParse(parsedJson);
  if (!validated.success) {
    throw new AppError('AI vision model output failed structured schema validation.', {
      statusCode: 502,
      code: 'AI_INVALID_RESPONSE',
      details: validated.error.issues,
    });
  }

  return {
    ...validated.data,
    modelIdentifier: `${mode === 'cloud' ? 'ollama-cloud' : 'ollama-local'}:${status.visionModel}`,
    language: metadata.language,
    generatedAt: new Date().toISOString(),
    elapsedMs: Date.now() - start,
    cached: false,
  };
}

export async function translateScanNarrativeWithOllama({ scan, targetLanguage }) {
  const status = await getOllamaStatus();
  const model = status.chatModel || status.visionModel;
  if (!status.available || !model) {
    throw new AppError(status.detail || 'No verified Ollama model is available for translation.', {
      statusCode: 503,
      code: MESSAGE_CODES.SERVICE_GEMINI_NOT_CONFIGURED,
    });
  }

  const { baseUrl, headers, mode } = resolveTargetEndpoint(status);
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

  const resp = await withOllamaRetry(
    () =>
      axios.post(
        `${baseUrl}/api/chat`,
        {
          model,
          stream: false,
          think: false,
          format: {
            type: 'object',
            properties: {
              suspectedCondition: { type: 'string' },
              observedSymptoms: { type: 'array', items: { type: 'string' } },
              possibleCauses: { type: 'array', items: { type: 'string' } },
              alternativeExplanations: { type: 'array', items: { type: 'string' } },
              weatherRiskContext: { type: 'string' },
              immediateSafeActions: { type: 'array', items: { type: 'string' } },
              preventiveGuidance: { type: 'array', items: { type: 'string' } },
              followUpQuestions: { type: 'array', items: { type: 'string' } },
              analysisLimitations: { type: 'string' },
            },
            required: Object.keys(translatablePayload),
          },
          messages: [
            {
              role: 'system',
              content: `Translate this JSON report faithfully into language code "${targetLanguage}" while preserving scientific caution and JSON structure.`,
            },
            { role: 'user', content: JSON.stringify(translatablePayload) },
          ],
          options: { temperature: 0.1 },
        },
        { headers, timeout: 25000 }
      ),
    { maxRetries: 1, mode }
  );

  return JSON.parse(resp.data?.message?.content || '{}');
}

export async function askAssistantWithOllama({
  message,
  language,
  history = [],
  scanContextSummary = '',
  signal,
}) {
  const status = await getOllamaStatus();
  const model = status.chatModel || status.visionModel;
  if (!status.available || !model) {
    throw new AppError(status.detail || 'No verified Ollama model is available.', {
      statusCode: 503,
      code: MESSAGE_CODES.SERVICE_GEMINI_NOT_CONFIGURED,
    });
  }

  const { baseUrl, headers, mode } = resolveTargetEndpoint(status);
  const messages = [
    {
      role: 'system',
      content: `You are BloomRakshak AI Assistant, a cautious horticultural advisor. Reply in language code "${language}". ${
        scanContextSummary ? `Recent scan context:\n${scanContextSummary}` : ''
      }`,
    },
    ...history.slice(-10).map((m) => ({
      role: m.role === 'user' ? 'user' : 'assistant',
      content: sanitizeUntrustedText(m.content, 1000),
    })),
    {
      role: 'user',
      content: wrapUntrustedField('farmerQuestion', message, 2000),
    },
  ];

  const resp = await withOllamaRetry(
    () =>
      axios.post(
        `${baseUrl}/api/chat`,
        {
          model,
          stream: false,
          think: false,
          messages,
          options: { temperature: 0.4 },
        },
        { headers, timeout: 28000, signal }
      ),
    { maxRetries: 1, mode, signal }
  );

  return {
    reply: resp.data?.message?.content || '',
    modelIdentifier: `${mode === 'cloud' ? 'ollama-cloud' : 'ollama-local'}:${model}`,
  };
}

export async function streamAssistantWithOllama({
  message,
  language,
  history = [],
  scanContextSummary = '',
  onDelta,
  signal,
}) {
  const status = await getOllamaStatus();
  const model = status.chatModel || status.visionModel;
  if (!status.available || !model) {
    throw new AppError(status.detail || 'No verified Ollama model is available.', {
      statusCode: 503,
      code: MESSAGE_CODES.SERVICE_GEMINI_NOT_CONFIGURED,
    });
  }

  const { baseUrl, headers, mode } = resolveTargetEndpoint(status);
  const messages = [
    {
      role: 'system',
      content: `You are BloomRakshak AI Assistant, a cautious horticultural advisor. Reply in language code "${language}". ${
        scanContextSummary ? `Recent scan context:\n${scanContextSummary}` : ''
      }`,
    },
    ...history.slice(-10).map((m) => ({
      role: m.role === 'user' ? 'user' : 'assistant',
      content: sanitizeUntrustedText(m.content, 1000),
    })),
    {
      role: 'user',
      content: wrapUntrustedField('farmerQuestion', message, 2000),
    },
  ];

  const resp = await withOllamaRetry(
    () =>
      axios.post(
        `${baseUrl}/api/chat`,
        {
          model,
          stream: true,
          think: false,
          messages,
          options: { temperature: 0.4 },
        },
        { headers, timeout: 30000, responseType: 'stream', signal }
      ),
    { maxRetries: 0, mode, signal }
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
      if (!trimmed) continue;
      try {
        const parsed = JSON.parse(trimmed);
        const delta = parsed?.message?.content;
        if (delta) {
          fullText += delta;
          if (onDelta) onDelta(delta);
        }
      } catch {
        // Ignore partial NDJSON line
      }
    }
  }

  return {
    reply: fullText,
    modelIdentifier: `${mode === 'cloud' ? 'ollama-cloud' : 'ollama-local'}:${model}`,
  };
}
