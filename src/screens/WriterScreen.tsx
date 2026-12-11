import React, { useRef, useState } from 'react';
import { Check, Copy, Loader2, Square } from 'lucide-react';
import { ErrorAlert } from '../components/ErrorAlert';
import { MarkdownRenderer } from '../components/MarkdownRenderer';
import {
  getLanguageMeta,
  SUPPORTED_LANGUAGES,
  type LanguageCode,
  type TranslationStrings,
} from '../i18n/translations';
import { AiServiceError, streamAiText, type ApiErrorInfo } from '../services/aiClient';

interface WriterScreenProps {
  t: TranslationStrings;
  language: LanguageCode;
}

const CONTENT_TYPES = [
  'Blog Post',
  'Professional Email',
  'Social Media Post',
  'YouTube Script',
  'Product Description',
  'Ad Copy',
];

const TONES = ['Professional', 'Friendly', 'Persuasive', 'Informative', 'Creative'];
const LENGTHS = ['Short', 'Medium', 'Detailed'];

export const WriterScreen: React.FC<WriterScreenProps> = ({ t, language }) => {
  const [contentType, setContentType] = useState(CONTENT_TYPES[0]);
  const [tone, setTone] = useState(TONES[0]);
  const [length, setLength] = useState(LENGTHS[1]);
  const [outputLanguage, setOutputLanguage] = useState(getLanguageMeta(language).name);
  const [audience, setAudience] = useState('');
  const [topic, setTopic] = useState('');
  const [output, setOutput] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<ApiErrorInfo | null>(null);
  const [copied, setCopied] = useState(false);

  const abortRef = useRef<AbortController | null>(null);

  const handleGenerate = async () => {
    if (!topic.trim() || loading) return;
    setLoading(true);
    setError(null);
    setOutput('');

    const controller = new AbortController();
    abortRef.current = controller;

    try {
      await streamAiText(
        '/api/ai/write',
        {
          contentType,
          tone,
          length,
          audience: audience.trim() || 'General readers',
          topic,
          language: outputLanguage,
        },
        (chunk) => setOutput((prev) => prev + chunk),
        controller.signal
      );
    } catch (err) {
      if (!(err instanceof DOMException && err.name === 'AbortError')) {
        if (err instanceof AiServiceError) {
          setError({ code: err.code, message: err.message });
        } else {
          setError({
            code: 'UPSTREAM_ERROR',
            message: 'Unable to generate content right now. Please try again.',
          });
        }
      }
    } finally {
      setLoading(false);
      abortRef.current = null;
    }
  };

  const wordCount = output.trim() ? output.trim().split(/\s+/).length : 0;

  const handleCopy = async () => {
    if (!output) return;
    try {
      await navigator.clipboard.writeText(output);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Ignore
    }
  };

  return (
    <div className="max-w-5xl mx-auto space-y-6 pb-8">
      <div className="space-y-1">
        <h1 className="font-display text-2xl sm:text-3xl font-bold text-white">
          {t.navWriter}
        </h1>
        <p className="text-sm text-slate-400">{t.descWriter}</p>
      </div>

      <div className="grid gap-6 lg:grid-cols-12 items-start">
        {/* Controls Column */}
        <div className="lg:col-span-5 rounded-2xl border border-white/[0.08] bg-[#0D1424] p-5 space-y-4">
          <div>
            <label className="block text-xs font-medium text-slate-400 mb-2">
              {t.contentTypeLabel}
            </label>
            <div className="grid grid-cols-2 gap-2">
              {CONTENT_TYPES.map((type) => (
                <button
                  key={type}
                  type="button"
                  onClick={() => setContentType(type)}
                  className={`min-h-[40px] px-3 py-2 rounded-xl text-xs font-medium text-start transition-colors border ${
                    contentType === type
                      ? 'bg-blue-600/20 border-blue-500/50 text-white'
                      : 'bg-[#080D18] border-white/[0.07] text-slate-300 hover:bg-white/[0.05]'
                  }`}
                >
                  {type}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label htmlFor="writer-topic" className="block text-xs font-medium text-slate-400 mb-1.5">
              {t.topicLabel}
            </label>
            <textarea
              id="writer-topic"
              value={topic}
              onChange={(e) => setTopic(e.target.value)}
              rows={4}
              placeholder={t.topicPlaceholder}
              className="w-full rounded-xl border border-white/10 bg-[#080D18] p-3 text-sm text-white placeholder:text-slate-500 focus:border-blue-500 focus:outline-none resize-none"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="writer-tone" className="block text-xs font-medium text-slate-400 mb-1.5">
                {t.toneLabel}
              </label>
              <select
                id="writer-tone"
                value={tone}
                onChange={(e) => setTone(e.target.value)}
                className="w-full min-h-[42px] rounded-xl border border-white/10 bg-[#080D18] px-3 text-sm text-white focus:border-blue-500 focus:outline-none"
              >
                {TONES.map((item) => (
                  <option key={item} value={item}>
                    {item}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="writer-length" className="block text-xs font-medium text-slate-400 mb-1.5">
                {t.lengthLabel}
              </label>
              <select
                id="writer-length"
                value={length}
                onChange={(e) => setLength(e.target.value)}
                className="w-full min-h-[42px] rounded-xl border border-white/10 bg-[#080D18] px-3 text-sm text-white focus:border-blue-500 focus:outline-none"
              >
                {LENGTHS.map((item) => (
                  <option key={item} value={item}>
                    {item}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label htmlFor="writer-audience" className="block text-xs font-medium text-slate-400 mb-1.5">
                {t.audienceLabel}
              </label>
              <input
                id="writer-audience"
                type="text"
                value={audience}
                onChange={(e) => setAudience(e.target.value)}
                placeholder="Founders, students, general…"
                className="w-full min-h-[42px] rounded-xl border border-white/10 bg-[#080D18] px-3 text-sm text-white placeholder:text-slate-500 focus:border-blue-500 focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="writer-lang" className="block text-xs font-medium text-slate-400 mb-1.5">
                {t.targetLanguage}
              </label>
              <select
                id="writer-lang"
                value={outputLanguage}
                onChange={(e) => setOutputLanguage(e.target.value)}
                className="w-full min-h-[42px] rounded-xl border border-white/10 bg-[#080D18] px-3 text-sm text-white focus:border-blue-500 focus:outline-none"
              >
                {SUPPORTED_LANGUAGES.map((l) => (
                  <option key={l.code} value={l.name}>
                    {l.nativeName} ({l.name})
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="pt-1 flex items-center gap-2">
            {loading ? (
              <button
                type="button"
                onClick={() => abortRef.current?.abort()}
                className="w-full min-h-[46px] rounded-xl bg-rose-600 hover:bg-rose-500 text-sm font-semibold text-white inline-flex items-center justify-center gap-2 transition-colors"
              >
                <Square className="w-4 h-4 fill-current" />
                <span>{t.stop}</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={handleGenerate}
                disabled={!topic.trim()}
                className="w-full min-h-[46px] rounded-xl bg-gradient-to-r from-blue-600 to-violet-600 hover:from-blue-500 hover:to-violet-500 disabled:opacity-40 text-sm font-semibold text-white inline-flex items-center justify-center gap-2 transition-all"
              >
                <span>{t.writeBtn}</span>
              </button>
            )}
          </div>
        </div>

        {/* Output Column */}
        <div className="lg:col-span-7 space-y-4">
          {error && (
            <ErrorAlert
              error={error}
              rateLimitTitle={t.rateLimitTitle}
              errorTitle={t.errorTitle}
              retryLabel={t.retry}
              onRetry={handleGenerate}
            />
          )}

          <div className="rounded-2xl border border-white/[0.08] bg-[#0A101E] p-5 sm:p-6 min-h-[380px] flex flex-col">
            <div className="flex items-center justify-between gap-3 pb-3 mb-4 border-b border-white/[0.06] text-xs text-slate-400">
              <div className="flex items-center gap-2 tabular-nums">
                <span>{contentType}</span>
                <span aria-hidden="true">·</span>
                <span>
                  {wordCount} {t.wordsLabel}
                </span>
              </div>
              {output && (
                <button
                  type="button"
                  onClick={handleCopy}
                  className="inline-flex items-center gap-1.5 text-slate-300 hover:text-white py-1 px-2.5 rounded-lg hover:bg-white/5 transition-colors"
                >
                  {copied ? (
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
              )}
            </div>

            {output ? (
              <MarkdownRenderer content={output} />
            ) : loading ? (
              <div className="flex items-center gap-3 text-sm text-slate-400 my-auto justify-center">
                <Loader2 className="w-5 h-5 animate-spin text-blue-400" />
                <span>{t.generating}</span>
              </div>
            ) : (
              <div className="my-auto text-center text-sm text-slate-500 max-w-sm mx-auto">
                {t.topicPlaceholder}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
