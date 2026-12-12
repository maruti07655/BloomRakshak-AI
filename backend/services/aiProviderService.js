import { env } from '../config/env.js';
import {
  analyzeFlowerImageWithGemini,
  translateScanNarrative as translateWithGemini,
  askAgriculturalAssistant as askWithGemini,
  streamAgriculturalAssistant as streamWithGemini,
  getGeminiStatus,
} from './geminiService.js';
import {
  getOllamaCloudStatus,
  getLocalOllamaStatus,
  analyzeFlowerImageWithOllama,
  translateScanNarrativeWithOllama,
  askAssistantWithOllama,
  streamAssistantWithOllama,
} from './ollamaService.js';
import {
  getOpenAiStatus,
  analyzeFlowerImageWithOpenAI,
  translateScanNarrativeWithOpenAI,
  askAssistantWithOpenAI,
  streamAssistantWithOpenAI,
} from './openaiService.js';
import { AppError } from '../utilities/AppError.js';
import { MESSAGE_CODES } from '../utilities/messageCodes.js';

function openAiSelected() {
  return env.AI_PROVIDER === 'openai';
}

export async function getAiEngineStatus({ forceRefresh = false } = {}) {
  if (openAiSelected()) {
    const openai = await getOpenAiStatus({ forceRefresh });
    return {
      provider: 'OpenAI',
      configured: openai.configured,
      available: openai.available,
      verified: openai.verified,
      visionSupported: openai.visionSupported,
      modelIdentifier: openai.modelIdentifier,
      status: openai.status,
      detail: openai.detail,
    };
  }

  const preferCloud = env.AI_PROVIDER === 'ollama-cloud' || (env.AI_PROVIDER === 'auto' && Boolean(env.OLLAMA_API_KEY));

  if (preferCloud) {
    const cloud = await getOllamaCloudStatus({ forceRefresh });
    if (cloud.available) {
      return {
        provider: 'Ollama Cloud AI',
        configured: true,
        available: true,
        verified: cloud.verified,
        visionSupported: cloud.visionSupported,
        modelIdentifier: cloud.modelIdentifier,
        status: 'operational',
        detail: cloud.detail,
      };
    }

    const local = await getLocalOllamaStatus({ forceRefresh });
    if (local.available) {
      return {
        provider: 'Local Ollama AI (Fallback)',
        configured: true,
        available: true,
        verified: local.verified,
        visionSupported: local.visionSupported,
        modelIdentifier: local.modelIdentifier,
        status: 'operational',
        detail: local.detail,
      };
    }

    const gemini = await getGeminiStatus();
    if (gemini.verified) {
      return {
        provider: 'Google Gemini Multimodal AI',
        configured: true,
        available: true,
        verified: true,
        visionSupported: true,
        modelIdentifier: gemini.modelIdentifier,
        status: 'operational',
        detail: gemini.detail,
      };
    }

    return {
      provider: 'Ollama Cloud AI',
      configured: cloud.configured,
      available: false,
      verified: false,
      visionSupported: cloud.visionSupported,
      modelIdentifier: cloud.visionModel || cloud.chatModel,
      status: cloud.status,
      detail: cloud.detail,
    };
  }

  const gemini = await getGeminiStatus();
  if (gemini.verified) {
    return {
      provider: 'Google Gemini Multimodal AI',
      configured: true,
      available: true,
      verified: true,
      visionSupported: true,
      modelIdentifier: gemini.modelIdentifier,
      status: 'operational',
      detail: gemini.detail,
    };
  }

  const local = await getLocalOllamaStatus({ forceRefresh });
  if (local.available) {
    return {
      provider: 'Local Ollama Vision AI',
      configured: true,
      available: true,
      verified: local.verified,
      visionSupported: local.visionSupported,
      modelIdentifier: local.modelIdentifier,
      status: 'operational',
      detail: local.detail,
    };
  }

  if (env.GEMINI_API_KEY) {
    return {
      provider: 'Google Gemini Multimodal AI',
      configured: true,
      available: false,
      verified: false,
      visionSupported: false,
      modelIdentifier: gemini.modelIdentifier,
      status: gemini.status === 'invalid_credentials' ? 'connection_failed' : 'unavailable',
      detail: gemini.detail,
    };
  }

  return {
    provider: 'AI Engine (Ollama Cloud / Local Ollama / Gemini)',
    configured: false,
    available: false,
    verified: false,
    visionSupported: false,
    modelIdentifier: null,
    status: 'configuration_required',
    detail: 'Configure OPENAI_API_KEY (AI_PROVIDER=openai), OLLAMA_API_KEY (with active usage credits), local Ollama, or a valid GEMINI_API_KEY.',
  };
}

async function resolveActiveProvider() {
  if (openAiSelected()) {
    const openai = await getOpenAiStatus();
    if (openai.available) return { kind: 'openai', status: openai };
    return { kind: 'none', detail: openai.detail };
  }

  const preferCloud = env.AI_PROVIDER === 'ollama-cloud' || (env.AI_PROVIDER === 'auto' && Boolean(env.OLLAMA_API_KEY));

  if (preferCloud) {
    const cloud = await getOllamaCloudStatus();
    if (cloud.available) return { kind: 'ollama', status: cloud };
    const local = await getLocalOllamaStatus();
    if (local.available) return { kind: 'ollama', status: local };
    const gemini = await getGeminiStatus();
    if (gemini.verified) return { kind: 'gemini', status: gemini };
    return { kind: 'none', detail: cloud.detail };
  }

  const gemini = await getGeminiStatus();
  if (gemini.verified) return { kind: 'gemini', status: gemini };
  const cloud = await getOllamaCloudStatus();
  if (cloud.available) return { kind: 'ollama', status: cloud };
  const local = await getLocalOllamaStatus();
  if (local.available) return { kind: 'ollama', status: local };
  return { kind: 'none', detail: gemini.configured ? gemini.detail : cloud.detail };
}

export async function analyzeFlowerImageWithAI(params) {
  const active = await resolveActiveProvider();
  if (active.kind === 'openai') return analyzeFlowerImageWithOpenAI(params);
  if (active.kind === 'ollama') return analyzeFlowerImageWithOllama(params);
  if (active.kind === 'gemini') return analyzeFlowerImageWithGemini(params);
  throw new AppError(
    active.detail ||
      'No eligible AI vision engine is currently available. Check OLLAMA_API_KEY credits/plan, local Ollama, or GEMINI_API_KEY.',
    {
      statusCode: 503,
      code: MESSAGE_CODES.SERVICE_GEMINI_NOT_CONFIGURED,
    }
  );
}

export async function translateScanNarrativeWithAI(params) {
  const active = await resolveActiveProvider();
  if (active.kind === 'openai') return translateScanNarrativeWithOpenAI(params);
  if (active.kind === 'ollama') return translateScanNarrativeWithOllama(params);
  if (active.kind === 'gemini') return translateWithGemini(params);
  throw new AppError(active.detail || 'No eligible AI provider is available for translation.', {
    statusCode: 503,
    code: MESSAGE_CODES.SERVICE_GEMINI_NOT_CONFIGURED,
  });
}

export async function askAgriculturalAssistantWithAI(params) {
  const active = await resolveActiveProvider();
  if (active.kind === 'openai') return askAssistantWithOpenAI(params);
  if (active.kind === 'ollama') return askAssistantWithOllama(params);
  if (active.kind === 'gemini') return askWithGemini(params);
  throw new AppError(active.detail || 'No eligible AI provider is available for the assistant.', {
    statusCode: 503,
    code: MESSAGE_CODES.SERVICE_GEMINI_NOT_CONFIGURED,
  });
}

export async function streamAgriculturalAssistantWithAI(params) {
  const active = await resolveActiveProvider();
  if (active.kind === 'openai') return streamAssistantWithOpenAI(params);
  if (active.kind === 'ollama') return streamAssistantWithOllama(params);
  if (active.kind === 'gemini') return streamWithGemini(params);
  throw new AppError(active.detail || 'No eligible AI provider is available for streaming.', {
    statusCode: 503,
    code: MESSAGE_CODES.SERVICE_GEMINI_NOT_CONFIGURED,
  });
}
