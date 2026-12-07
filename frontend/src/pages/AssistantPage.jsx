import React, { useState, useRef, useEffect } from 'react';
import {
  Send,
  Trash2,
  Copy,
  Mic,
  MicOff,
  Volume2,
  AlertTriangle,
  Loader2,
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../contexts/AuthContext.jsx';
import { useLanguage } from '../hooks/useLanguage.js';
import { useToast } from '../contexts/ToastContext.jsx';
import { API_BASE_URL, TOKEN_STORAGE_KEY, api, extractApiError } from '../services/api.js';
import { getBcp47ForLang } from '../locales/index.js';
import { BotanicalMascot } from '../components/brand/BotanicalMascot.jsx';

export function AssistantPage() {
  const { t } = useTranslation();
  const { isDemoMode } = useAuth();
  const { currentLanguage } = useLanguage();
  const { showToast } = useToast();

  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  const [includeScanContext, setIncludeScanContext] = useState(false);
  const [sessionId, setSessionId] = useState(null);
  const [streaming, setStreaming] = useState(false);
  const [listening, setListening] = useState(false);
  const [configNotice, setConfigNotice] = useState('');
  const recognitionRef = useRef(null);
  const endRef = useRef(null);

  const SpeechRecognitionCtor =
    typeof window !== 'undefined'
      ? window.SpeechRecognition || window.webkitSpeechRecognition
      : null;
  const ttsSupported = typeof window !== 'undefined' && 'speechSynthesis' in window;

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const sendMessage = async (textOverride) => {
    const query = (textOverride ?? input).trim();
    if (!query || streaming) return;

    setConfigNotice('');
    if (!textOverride) setInput('');

    const historySnapshot = messages.slice(-10).map((m) => ({ role: m.role, content: m.content }));
    const assistantMsgId = `asst-${Date.now()}`;

    setMessages((prev) => [
      ...prev,
      { id: `usr-${Date.now()}`, role: 'user', content: query },
      { id: assistantMsgId, role: 'assistant', content: '' },
    ]);
    setStreaming(true);

    try {
      const token =
        window.localStorage.getItem(TOKEN_STORAGE_KEY) ||
        window.sessionStorage.getItem(TOKEN_STORAGE_KEY);

      const resp = await fetch(`${API_BASE_URL}/assistant/stream`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token && !isDemoMode ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({
          sessionId,
          message: query,
          language: currentLanguage,
          includeScanContext: !isDemoMode && includeScanContext,
          history: historySnapshot,
        }),
      });

      if (!resp.ok || !resp.body) {
        const errJson = await resp.json().catch(() => ({}));
        throw { response: { status: resp.status, data: errJson } };
      }

      const reader = resp.body.getReader();
      const decoder = new TextDecoder();
      let buffer = '';

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        const events = buffer.split('\n\n');
        buffer = events.pop() || '';

        for (const chunk of events) {
          const eventMatch = chunk.match(/^event:\s*(.+)$/m);
          const dataMatch = chunk.match(/^data:\s*(.+)$/m);
          if (!dataMatch) continue;
          const eventType = eventMatch?.[1]?.trim() || 'message';
          const payload = JSON.parse(dataMatch[1]);

          if (eventType === 'delta' && payload.text) {
            setMessages((prev) =>
              prev.map((m) =>
                m.id === assistantMsgId ? { ...m, content: m.content + payload.text } : m
              )
            );
          } else if (eventType === 'done') {
            if (payload.sessionId) setSessionId(payload.sessionId);
          } else if (eventType === 'error') {
            throw { response: { status: 503, data: payload } };
          }
        }
      }
    } catch (err) {
      // Fallback to unary endpoint if streaming transport failed (unless unconfigured)
      const parsed = extractApiError(err);
      if (parsed.code === 'SERVICE_GEMINI_NOT_CONFIGURED') {
        setMessages((prev) => prev.filter((m) => m.id !== assistantMsgId));
        setConfigNotice(t(`messages.${parsed.code}`, { defaultValue: parsed.message }));
      } else {
        try {
          const fallback = await api.post('/assistant/chat', {
            sessionId,
            message: query,
            language: currentLanguage,
            includeScanContext: !isDemoMode && includeScanContext,
            history: historySnapshot,
          });
          setMessages((prev) =>
            prev.map((m) =>
              m.id === assistantMsgId ? { ...m, content: fallback.data.data.reply } : m
            )
          );
          if (fallback.data.data.sessionId) setSessionId(fallback.data.data.sessionId);
        } catch (err2) {
          setMessages((prev) => prev.filter((m) => m.id !== assistantMsgId));
          const p2 = extractApiError(err2);
          if (p2.code === 'SERVICE_GEMINI_NOT_CONFIGURED') {
            setConfigNotice(t(`messages.${p2.code}`, { defaultValue: p2.message }));
          } else {
            showToast(t(`messages.${p2.code}`, { defaultValue: p2.message }), 'error');
          }
        }
      }
    } finally {
      setStreaming(false);
    }
  };

  const toggleVoice = () => {
    if (!SpeechRecognitionCtor) {
      showToast(t('assistant.voiceUnsupported'), 'info');
      return;
    }
    if (listening && recognitionRef.current) {
      recognitionRef.current.stop();
      setListening(false);
      return;
    }
    const rec = new SpeechRecognitionCtor();
    rec.lang = getBcp47ForLang(currentLanguage);
    rec.interimResults = false;
    rec.onresult = (event) => {
      const transcript = event.results?.[0]?.[0]?.transcript || '';
      setInput((prev) => (prev ? `${prev} ${transcript}` : transcript));
    };
    rec.onerror = () => setListening(false);
    rec.onend = () => setListening(false);
    recognitionRef.current = rec;
    setListening(true);
    rec.start();
  };

  const speakText = (text) => {
    if (!ttsSupported || !text) return;
    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(text);
    utter.lang = getBcp47ForLang(currentLanguage);
    window.speechSynthesis.speak(utter);
  };

  const suggested = [t('assistant.q1'), t('assistant.q2'), t('assistant.q3'), t('assistant.q4')];

  return (
    <div className="space-y-5 max-w-5xl mx-auto">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <BotanicalMascot size={52} mood={streaming ? 'thinking' : 'calm'} />
          <div>
            <h1 className="text-2xl font-semibold text-[#123D2B]">{t('assistant.title')}</h1>
            <p className="text-sm text-[#182521]/75">{t('assistant.subtitle')}</p>
          </div>
        </div>
        {messages.length > 0 && (
          <button
            type="button"
            onClick={() => {
              setMessages([]);
              setSessionId(null);
            }}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[#123D2B]/20 bg-white px-3 py-2 text-xs font-semibold text-[#123D2B] hover:bg-[#F7F8F2] cursor-pointer"
          >
            <Trash2 className="w-3.5 h-3.5" />
            {t('assistant.clear')}
          </button>
        )}
      </div>

      {configNotice && (
        <div className="rounded-2xl border border-amber-300 bg-amber-50 p-4 flex items-start gap-3 text-sm text-amber-950">
          <AlertTriangle className="w-5 h-5 text-amber-700 shrink-0 mt-0.5" />
          <div>
            <p className="font-semibold">{t('common.configurationRequired')}</p>
            <p>{configNotice}</p>
          </div>
        </div>
      )}

      {/* Conversation Surface */}
      <div className="rounded-3xl border border-[#123D2B]/12 bg-white shadow-xs flex flex-col min-h-[420px] max-h-[62vh]">
        <div className="flex-1 overflow-y-auto p-5 space-y-4">
          {messages.length === 0 ? (
            <div className="space-y-4 py-4">
              <p className="text-xs font-bold uppercase tracking-wider text-[#27865B]">
                {t('assistant.suggestedTitle')}
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {suggested.map((q) => (
                  <button
                    key={q}
                    type="button"
                    onClick={() => sendMessage(q)}
                    className="text-left rounded-2xl border border-[#123D2B]/12 bg-[#F7F8F2] p-3.5 text-sm text-[#123D2B] hover:border-[#27865B] transition-colors cursor-pointer"
                  >
                    {q}
                  </button>
                ))}
              </div>
              <p className="text-xs text-[#182521]/60">{t('assistant.voiceUnsupported')}</p>
            </div>
          ) : (
            messages.map((msg) => (
              <div
                key={msg.id}
                className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
              >
                <div
                  className={`max-w-[85%] rounded-2xl px-4 py-3 text-sm leading-relaxed space-y-2 ${
                    msg.role === 'user'
                      ? 'bg-[#123D2B] text-white'
                      : 'bg-[#F7F8F2] border border-[#123D2B]/10 text-[#182521]'
                  }`}
                >
                  <p className="whitespace-pre-wrap">
                    {msg.content || (streaming ? t('common.loading') : '')}
                  </p>
                  {msg.role === 'assistant' && msg.content && (
                    <div className="flex items-center gap-3 pt-1 border-t border-[#123D2B]/10 text-[11px] text-[#123D2B]/75">
                      <button
                        type="button"
                        onClick={() => {
                          navigator.clipboard?.writeText(msg.content);
                          showToast(t('common.copied'), 'success', 2000);
                        }}
                        className="inline-flex items-center gap-1 hover:text-[#123D2B] cursor-pointer"
                      >
                        <Copy className="w-3 h-3" />
                        {t('common.copy')}
                      </button>
                      {ttsSupported && (
                        <button
                          type="button"
                          onClick={() => speakText(msg.content)}
                          className="inline-flex items-center gap-1 hover:text-[#123D2B] cursor-pointer"
                        >
                          <Volume2 className="w-3 h-3" />
                          {t('assistant.speakReply')}
                        </button>
                      )}
                    </div>
                  )}
                </div>
              </div>
            ))
          )}
          <div ref={endRef} />
        </div>

        {/* Input Footer */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            sendMessage();
          }}
          className="border-t border-[#123D2B]/10 p-4 space-y-2.5"
        >
          {!isDemoMode && (
            <label className="inline-flex items-center gap-2 text-xs text-[#182521]/75 cursor-pointer">
              <input
                type="checkbox"
                checked={includeScanContext}
                onChange={(e) => setIncludeScanContext(e.target.checked)}
                className="rounded border-[#123D2B]/30"
              />
              {t('assistant.includeContext')}
            </label>
          )}
          <div className="flex gap-2">
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder={t('assistant.placeholder')}
              className="flex-1 rounded-xl border border-[#123D2B]/20 px-3.5 py-2.5 text-sm focus:border-[#27865B] focus:outline-none"
            />
            {SpeechRecognitionCtor && (
              <button
                type="button"
                onClick={toggleVoice}
                aria-label={listening ? t('assistant.voiceStop') : t('assistant.voiceInput')}
                className={`rounded-xl border px-3 py-2.5 cursor-pointer ${
                  listening
                    ? 'border-red-400 bg-red-50 text-red-700'
                    : 'border-[#123D2B]/20 text-[#123D2B] hover:bg-[#F7F8F2]'
                }`}
              >
                {listening ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
              </button>
            )}
            <button
              type="submit"
              disabled={streaming || !input.trim()}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#123D2B] text-white px-4 py-2.5 text-sm font-semibold hover:bg-[#1a523b] disabled:opacity-60 cursor-pointer"
            >
              {streaming ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
              <span className="hidden sm:inline">{t('assistant.send')}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
