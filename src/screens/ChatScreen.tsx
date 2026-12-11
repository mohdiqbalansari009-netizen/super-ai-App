import React, { useEffect, useRef, useState } from 'react';
import { Check, Copy, Plus, Send, Square, Trash2 } from 'lucide-react';
import { ErrorAlert } from '../components/ErrorAlert';
import { MarkdownRenderer } from '../components/MarkdownRenderer';
import {
  getLanguageMeta,
  type LanguageCode,
  type TranslationStrings,
} from '../i18n/translations';
import { AiServiceError, streamAiText, type ApiErrorInfo } from '../services/aiClient';

export interface ChatMessage {
  id: string;
  role: 'user' | 'model';
  text: string;
  timestamp: number;
}

const STORAGE_KEY = 'superai_chat_history_v1';

interface ChatScreenProps {
  t: TranslationStrings;
  language: LanguageCode;
  prefillPrompt?: string;
  onConsumePrefill?: () => void;
}

const STARTER_PROMPTS: Record<LanguageCode, string[]> = {
  en: [
    'Plan a focused 7-day learning roadmap for TypeScript',
    'Write a polite follow-up email after a job interview',
    'Explain how HTTPS encryption works in simple terms',
  ],
  hi: [
    'वेब डेवलपमेंट सीखने के लिए 7 दिन का आसान रोडमैप बनाएँ',
    'इंटरव्यू के बाद एक पेशेवर धन्यवाद ईमेल लिखें',
    'आर्टिफिशियल इंटेलिजेंस आसान भाषा में कैसे काम करता है?',
  ],
  ur: [
    'پروگرامنگ سیکھنے کے لیے 7 دن کا سادہ شیڈول بنائیں',
    'انٹرویو کے بعد ایک شائستہ فالو اپ ای میل لکھیں',
    'مصنوعی ذہانت آسان الفاظ میں کیسے کام کرتی ہے؟',
  ],
  ar: [
    'ضع خطة عملية لتعلّم أساسيات البرمجة في 7 أيام',
    'اكتب رسالة بريد إلكتروني مهذبة بعد مقابلة عمل',
    'اشرح كيف يعمل تشفير HTTPS بلغة مبسطة',
  ],
  es: [
    'Crea un plan de 7 días para aprender TypeScript desde cero',
    'Redacta un correo profesional tras una entrevista laboral',
    'Explica en palabras sencillas cómo funciona el cifrado HTTPS',
  ],
  fr: [
    'Propose un plan de 7 jours pour débuter en TypeScript',
    'Rédige un e-mail professionnel de suivi après un entretien',
    'Explique simplement comment fonctionne le chiffrement HTTPS',
  ],
  de: [
    'Erstelle einen 7-Tage-Lernplan für TypeScript-Einsteiger',
    'Formuliere eine höfliche Follow-up-E-Mail nach einem Vorstellungsgespräch',
    'Erkläre einfach, wie HTTPS-Verschlüsselung funktioniert',
  ],
  pt: [
    'Monte um plano de 7 dias para aprender TypeScript do zero',
    'Escreva um e-mail educado de acompanhamento após entrevista',
    'Explique de forma simples como funciona a criptografia HTTPS',
  ],
  ja: [
    '初心者向けのTypeScript 7日間学習プランを作って',
    '面接後のお礼メールを丁寧に作成して',
    'HTTPS暗号化の仕組みをわかりやすく説明して',
  ],
  zh: [
    '制定一份 7 天 TypeScript 入门学习计划',
    '写一封面试后的礼貌跟进邮件',
    '用通俗易懂的语言解释 HTTPS 加密原理',
  ],
};

export const ChatScreen: React.FC<ChatScreenProps> = ({
  t,
  language,
  prefillPrompt,
  onConsumePrefill,
}) => {
  const [messages, setMessages] = useState<ChatMessage[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) return parsed;
      }
    } catch {
      // Ignore storage error
    }
    return [];
  });
  const [input, setInput] = useState('');
  const [isStreaming, setIsStreaming] = useState(false);
  const [error, setError] = useState<ApiErrorInfo | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const abortRef = useRef<AbortController | null>(null);
  const endRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (prefillPrompt) {
      setInput(prefillPrompt);
      onConsumePrefill?.();
    }
  }, [prefillPrompt, onConsumePrefill]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(messages.slice(-40)));
    } catch {
      // Ignore storage quota error
    }
  }, [messages]);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isStreaming]);

  const sendMessage = async (textOverride?: string) => {
    const content = (textOverride ?? input).trim();
    if (!content || isStreaming) return;

    setError(null);
    setInput('');

    const userMsg: ChatMessage = {
      id: `u-${Date.now()}`,
      role: 'user',
      text: content,
      timestamp: Date.now(),
    };
    const modelMsgId = `m-${Date.now() + 1}`;
    const placeholderModelMsg: ChatMessage = {
      id: modelMsgId,
      role: 'model',
      text: '',
      timestamp: Date.now() + 1,
    };

    const nextHistory = [...messages, userMsg];
    setMessages([...nextHistory, placeholderModelMsg]);
    setIsStreaming(true);

    const controller = new AbortController();
    abortRef.current = controller;

    try {
      const langMeta = getLanguageMeta(language);
      await streamAiText(
        '/api/ai/chat',
        {
          messages: nextHistory.map((m) => ({ role: m.role, text: m.text })),
          uiLanguage: langMeta.name,
        },
        (chunk) => {
          setMessages((prev) =>
            prev.map((m) => (m.id === modelMsgId ? { ...m, text: m.text + chunk } : m))
          );
        },
        controller.signal
      );
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') {
        setMessages((prev) => prev.filter((m) => !(m.id === modelMsgId && !m.text.trim())));
      } else {
        setMessages((prev) => prev.filter((m) => !(m.id === modelMsgId && !m.text.trim())));
        if (err instanceof AiServiceError) {
          setError({ code: err.code, message: err.message });
        } else {
          setError({
            code: 'UPSTREAM_ERROR',
            message: 'Unable to reach AI Chat right now. Please try again.',
          });
        }
      }
    } finally {
      setIsStreaming(false);
      abortRef.current = null;
    }
  };

  const handleStop = () => {
    abortRef.current?.abort();
  };

  const handleClear = () => {
    if (isStreaming) handleStop();
    setMessages([]);
    setError(null);
    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch {
      // Ignore
    }
  };

  const handleCopy = async (id: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      setTimeout(() => setCopiedId(null), 1800);
    } catch {
      // Clipboard blocked
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      sendMessage();
    }
  };

  const prompts = STARTER_PROMPTS[language] ?? STARTER_PROMPTS.en;

  return (
    <div className="flex flex-col h-[calc(100dvh-136px)] lg:h-[calc(100dvh-108px)] max-w-4xl mx-auto">
      {/* Toolbar */}
      <div className="flex items-center justify-between gap-4 pb-4 border-b border-white/[0.08] shrink-0">
        <div>
          <h1 className="font-display text-xl sm:text-2xl font-bold text-white">{t.navChat}</h1>
          <p className="text-xs sm:text-sm text-slate-400">{t.descChat}</p>
        </div>
        {messages.length > 0 && (
          <button
            type="button"
            onClick={handleClear}
            className="inline-flex items-center gap-2 min-h-[40px] px-3.5 py-2 rounded-xl border border-white/10 bg-white/[0.03] hover:bg-white/[0.08] text-xs sm:text-sm font-medium text-slate-200 transition-colors whitespace-nowrap shrink-0"
          >
            <Plus className="w-4 h-4" />
            <span>{t.newChat}</span>
          </button>
        )}
      </div>

      {/* Message list */}
      <div className="flex-1 overflow-y-auto py-5 space-y-5 pe-1">
        {messages.length === 0 ? (
          <div className="h-full flex flex-col items-center justify-center text-center px-4 py-8">
            <img
              src="/pwa-192x192.png"
              alt="SUPER AI APP"
              referrerPolicy="no-referrer"
              className="w-14 h-14 rounded-2xl border border-white/10 mb-5 object-cover"
            />
            <h2 className="font-display text-xl sm:text-2xl font-bold text-white max-w-md text-balance">
              {t.chatEmptyTitle}
            </h2>
            <p className="mt-2 text-sm text-slate-400 max-w-md">
              {t.chatEmptySubtitle}
            </p>
            <div className="mt-7 grid gap-2.5 w-full max-w-xl">
              {prompts.map((prompt, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => sendMessage(prompt)}
                  className="text-start min-h-[46px] px-4 py-3 rounded-xl border border-white/[0.08] bg-[#0E1525] hover:bg-[#131D34] hover:border-blue-500/40 text-sm text-slate-200 transition-colors"
                >
                  {prompt}
                </button>
              ))}
            </div>
          </div>
        ) : (
          messages.map((msg) => {
            const isUser = msg.role === 'user';
            return (
              <div
                key={msg.id}
                className={`flex ${isUser ? 'justify-end' : 'justify-start'}`}
              >
                <div
                  className={`max-w-[92%] sm:max-w-[82%] rounded-2xl px-4 py-3.5 ${
                    isUser
                      ? 'bg-gradient-to-br from-blue-600 to-violet-600 text-white'
                      : 'bg-[#0E1525] border border-white/[0.08] text-slate-100'
                  }`}
                >
                  {isUser ? (
                    <p className="text-[15px] leading-relaxed whitespace-pre-wrap break-words">
                      {msg.text}
                    </p>
                  ) : msg.text ? (
                    <>
                      <MarkdownRenderer content={msg.text} />
                      <div className="mt-3 pt-2 border-t border-white/[0.06] flex items-center justify-end">
                        <button
                          type="button"
                          onClick={() => handleCopy(msg.id, msg.text)}
                          className="inline-flex items-center gap-1.5 text-xs text-slate-400 hover:text-white transition-colors py-1 px-2 rounded-lg hover:bg-white/5"
                        >
                          {copiedId === msg.id ? (
                            <>
                              <Check className="w-3.5 h-3.5 text-emerald-400" />
                              <span>{t.copied}</span>
                            </>
                          ) : (
                            <>
                              <Copy className="w-3.5 h-3.5" />
                              <span>{t.copy}</span>
                            </>
                          )}
                        </button>
                      </div>
                    </>
                  ) : (
                    <div className="flex items-center gap-2 py-1 text-sm text-slate-400">
                      <span className="inline-block w-4 h-4 rounded-full border-2 border-blue-400 border-t-transparent animate-spin" />
                      <span>{t.generating}</span>
                    </div>
                  )}
                </div>
              </div>
            );
          })
        )}

        {error && (
          <ErrorAlert
            error={error}
            rateLimitTitle={t.rateLimitTitle}
            errorTitle={t.errorTitle}
            retryLabel={t.retry}
            onRetry={() => {
              const lastUser = [...messages].reverse().find((m) => m.role === 'user');
              if (lastUser) {
                setMessages((prev) => prev.filter((m) => m.id !== lastUser.id));
                sendMessage(lastUser.text);
              }
            }}
          />
        )}
        <div ref={endRef} />
      </div>

      {/* Input Composer */}
      <div className="pt-3 border-t border-white/[0.08] shrink-0">
        <div className="flex items-end gap-2 rounded-2xl border border-white/12 bg-[#0E1525] p-2 focus-within:border-blue-500/60 transition-colors">
          <textarea
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={handleKeyDown}
            rows={1}
            placeholder={t.chatPlaceholder}
            className="flex-1 resize-none bg-transparent px-3 py-2.5 text-sm sm:text-[15px] text-white placeholder:text-slate-500 focus:outline-none max-h-36"
          />
          {messages.length > 0 && !isStreaming && (
            <button
              type="button"
              onClick={handleClear}
              title={t.clear}
              aria-label={t.clear}
              className="min-h-[44px] min-w-[44px] rounded-xl text-slate-400 hover:text-white hover:bg-white/5 flex items-center justify-center transition-colors shrink-0"
            >
              <Trash2 className="w-4 h-4" />
            </button>
          )}
          {isStreaming ? (
            <button
              type="button"
              onClick={handleStop}
              className="min-h-[44px] px-4 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-sm font-medium inline-flex items-center gap-2 transition-colors shrink-0"
            >
              <Square className="w-4 h-4 fill-current" />
              <span className="hidden sm:inline">{t.stop}</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={() => sendMessage()}
              disabled={!input.trim()}
              aria-label="Send"
              className="min-h-[44px] min-w-[44px] px-4 rounded-xl bg-gradient-to-r from-blue-600 to-violet-600 hover:from-blue-500 hover:to-violet-500 disabled:opacity-40 disabled:pointer-events-none text-white flex items-center justify-center transition-all shrink-0"
            >
              <Send className="w-4 h-4 rtl:rotate-180" />
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
