import { ChatSession } from '../models/ChatSession.js';
import { Scan } from '../models/Scan.js';
import { isDatabaseConnected } from '../config/db.js';
import {
  askAgriculturalAssistantWithAI,
  streamAgriculturalAssistantWithAI,
} from '../services/aiProviderService.js';
import { sendSuccess } from '../utilities/apiResponse.js';
import { AppError } from '../utilities/AppError.js';
import { MESSAGE_CODES } from '../utilities/messageCodes.js';

async function buildPermittedScanContext(user, includeScanContext) {
  if (!includeScanContext || !user || !isDatabaseConnected()) {
    return { summary: '', scanIds: [] };
  }
  const recent = await Scan.find({ owner: user._id })
    .sort({ generatedAt: -1 })
    .limit(4)
    .select('scanId crop floweringStage screeningStatus suspectedCondition estimatedVisibleSeverity generatedAt')
    .lean();

  if (!recent.length) return { summary: '', scanIds: [] };
  const summary = recent
    .map(
      (s) =>
        `- ${s.scanId} (${s.crop}, ${s.floweringStage}): ${s.screeningStatus} | ${s.suspectedCondition} | severity: ${s.estimatedVisibleSeverity}`
    )
    .join('\n');
  return { summary, scanIds: recent.map((s) => s.scanId) };
}

export async function chatWithAssistant(req, res, next) {
  const abortController = new AbortController();
  res.on('close', () => {
    if (!res.writableEnded) abortController.abort();
  });

  try {
    const { sessionId, message, language, includeScanContext, history = [] } = req.validatedBody;
    const { summary, scanIds } = await buildPermittedScanContext(req.user, includeScanContext);

    const aiResp = await askAgriculturalAssistantWithAI({
      message,
      language,
      history,
      scanContextSummary: summary,
      signal: abortController.signal,
    });

    let activeSession = null;
    if (req.user && isDatabaseConnected()) {
      if (sessionId) {
        activeSession = await ChatSession.findOne({ _id: sessionId, owner: req.user._id });
      }
      if (!activeSession) {
        activeSession = await ChatSession.create({
          owner: req.user._id,
          title: message.slice(0, 80),
          language,
          includeScanContext,
          messages: [],
        });
      }
      activeSession.language = language;
      activeSession.includeScanContext = includeScanContext;
      activeSession.messages.push(
        { role: 'user', content: message, language, referencedScanIds: scanIds },
        { role: 'assistant', content: aiResp.reply, language, referencedScanIds: scanIds }
      );
      await activeSession.save();
    }

    return sendSuccess(res, {
      code: 'ASSISTANT_REPLY',
      message: 'Assistant response generated.',
      data: {
        reply: aiResp.reply,
        modelIdentifier: aiResp.modelIdentifier,
        language,
        sessionId: activeSession?._id?.toString() || null,
        referencedScanIds: scanIds,
      },
    });
  } catch (err) {
    return next(err);
  }
}

export async function streamAssistantChat(req, res, next) {
  const abortController = new AbortController();
  res.on('close', () => {
    if (!res.writableEnded) abortController.abort();
  });

  try {
    const { sessionId, message, language, includeScanContext, history = [] } = req.validatedBody;
    const { summary, scanIds } = await buildPermittedScanContext(req.user, includeScanContext);

    res.setHeader('Content-Type', 'text/event-stream; charset=utf-8');
    res.setHeader('Cache-Control', 'no-cache, no-transform');
    res.setHeader('Connection', 'keep-alive');
    res.flushHeaders?.();

    const writeEvent = (event, data) => {
      res.write(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`);
    };

    const result = await streamAgriculturalAssistantWithAI({
      message,
      language,
      history,
      scanContextSummary: summary,
      onDelta: (chunk) => writeEvent('delta', { text: chunk }),
      signal: abortController.signal,
    });

    let activeSessionId = sessionId || null;
    if (req.user && isDatabaseConnected()) {
      let activeSession = sessionId
        ? await ChatSession.findOne({ _id: sessionId, owner: req.user._id })
        : null;
      if (!activeSession) {
        activeSession = await ChatSession.create({
          owner: req.user._id,
          title: message.slice(0, 80),
          language,
          includeScanContext,
          messages: [],
        });
      }
      activeSession.messages.push(
        { role: 'user', content: message, language, referencedScanIds: scanIds },
        { role: 'assistant', content: result.reply, language, referencedScanIds: scanIds }
      );
      await activeSession.save();
      activeSessionId = activeSession._id.toString();
    }

    writeEvent('done', {
      reply: result.reply,
      modelIdentifier: result.modelIdentifier,
      sessionId: activeSessionId,
      referencedScanIds: scanIds,
    });
    return res.end();
  } catch (err) {
    if (res.headersSent) {
      res.write(
        `event: error\ndata: ${JSON.stringify({
          code: err?.code || 'INTERNAL_ERROR',
          message: err?.message || 'Streaming error',
        })}\n\n`
      );
      return res.end();
    }
    return next(err);
  }
}

export async function listChatSessions(req, res, next) {
  try {
    const sessions = await ChatSession.find({ owner: req.user._id })
      .sort({ updatedAt: -1 })
      .limit(20)
      .lean();
    return sendSuccess(res, {
      code: 'OK',
      message: 'Assistant sessions retrieved.',
      data: { sessions },
    });
  } catch (err) {
    return next(err);
  }
}

export async function deleteChatSession(req, res, next) {
  try {
    const deleted = await ChatSession.findOneAndDelete({ _id: req.params.id, owner: req.user._id });
    if (!deleted) {
      throw new AppError('Chat session not found.', {
        statusCode: 404,
        code: MESSAGE_CODES.RESOURCE_NOT_FOUND,
      });
    }
    return sendSuccess(res, {
      code: 'OK',
      message: 'Conversation cleared.',
      data: null,
    });
  } catch (err) {
    return next(err);
  }
}
