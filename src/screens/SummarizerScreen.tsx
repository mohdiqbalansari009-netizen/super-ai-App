import React, { useState } from 'react';
import { Check, Copy, Loader2 } from 'lucide-react';
import { ErrorAlert } from '../components/ErrorAlert';
import {
  getLanguageMeta,
  SUPPORTED_LANGUAGES,
  type LanguageCode,
  type TranslationStrings,
} from '../i18n/translations';
import { AiServiceError, postAiJson, type ApiErrorInfo } from '../services/aiClient';

interface SummarizeResult {
  summary: string;
  keyPoints: string[];
  actionItems: string[];
}

interface SummarizerScreenProps {
  t: TranslationStrings;
  language: LanguageCode;
}

const FORMATS = [
  { id: 'bullets', label: 'Key Bullets' },
  { id: 'executive', label: 'Executive Brief' },
  { id: 'simple', label: 'Plain Language' },
  { id: 'academic', label: 'Study Brief' },
];

const LENGTHS = ['Short', 'Medium', 'Detailed'];

function countWords(str: string): number {
  const cleaned = str.trim();
  if (!cleaned) return 0;
  return cleaned.split(/\s+/).length;
}

export const SummarizerScreen: React.FC<SummarizerScreenProps> = ({ t, language }) => {
  const [sourceText, setSourceText] = useState('');
  const [format, setFormat] = useState(FORMATS[0].id);
  const [length, setLength] = useState(LENGTHS[1]);
  const [outputLanguage, setOutputLanguage] = useState(getLanguageMeta(language).name);
  const [result, setResult] = useState<SummarizeResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<ApiErrorInfo | null>(null);
  const [copied, setCopied] = useState(false);

  const handleSummarize = async () => {
    if (!sourceText.trim() || loading) return;
    setLoading(true);
    setError(null);

    try {
      const data = await postAiJson<SummarizeResult>('/api/ai/summarize', {
        text: sourceText,
        format,
        length,
        language: outputLanguage,
      });
      setResult(data);
    } catch (err) {
      if (err instanceof AiServiceError) {
        setError({ code: err.code, message: err.message });
      } else {
        setError({
          code: 'UPSTREAM_ERROR',
          message: 'Summarization failed. Please try again.',
        });
      }
    } finally {
      setLoading(false);
    }
  };

  const originalWords = countWords(sourceText);
  const summaryWords = result
    ? countWords([result.summary, ...(result.keyPoints ?? [])].join(' '))
    : 0;
  const reduction =
    originalWords > 0 && summaryWords > 0
      ? Math.max(0, Math.round((1 - summaryWords / originalWords) * 100))
      : 0;

  const handleCopy = async () => {
    if (!result) return;
    const combined = [
      result.summary,
      '',
      ...(result.keyPoints ?? []).map((p) => `- ${p}`),
      ...(result.actionItems?.length
        ? ['', `${t.actionItems}:`, ...result.actionItems.map((a) => `- ${a}`)]
        : []),
    ].join('\n');
    try {
      await navigator.clipboard.writeText(combined);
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
          {t.navSummarize}
        </h1>
        <p className="text-sm text-slate-400">{t.descSummarize}</p>
      </div>

      {/* Controls */}
      <div className="rounded-2xl border border-white/[0.08] bg-[#0D1424] p-4 flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-1.5">
          {FORMATS.map((f) => (
            <button
              key={f.id}
              type="button"
              onClick={() => setFormat(f.id)}
              className={`min-h-[38px] px-3 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap ${
                format === f.id
                  ? 'bg-blue-600 text-white'
                  : 'bg-white/[0.04] text-slate-300 hover:bg-white/[0.08]'
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <select
            aria-label={t.lengthLabel}
            value={length}
            onChange={(e) => setLength(e.target.value)}
            className="min-h-[38px] rounded-lg border border-white/10 bg-[#080D18] px-3 text-xs text-white focus:border-blue-500 focus:outline-none"
          >
            {LENGTHS.map((l) => (
              <option key={l} value={l}>
                {l}
              </option>
            ))}
          </select>

          <select
            aria-label={t.targetLanguage}
            value={outputLanguage}
            onChange={(e) => setOutputLanguage(e.target.value)}
            className="min-h-[38px] rounded-lg border border-white/10 bg-[#080D18] px-3 text-xs text-white focus:border-blue-500 focus:outline-none"
          >
            {SUPPORTED_LANGUAGES.map((l) => (
              <option key={l.code} value={l.name}>
                {l.nativeName}
              </option>
            ))}
          </select>
        </div>
      </div>

      {error && (
        <ErrorAlert
          error={error}
          rateLimitTitle={t.rateLimitTitle}
          errorTitle={t.errorTitle}
          retryLabel={t.retry}
          onRetry={handleSummarize}
        />
      )}

      <div className="grid gap-5 lg:grid-cols-2 items-stretch">
        {/* Source Text */}
        <div className="rounded-2xl border border-white/[0.08] bg-[#0D1424] p-4 flex flex-col gap-3">
          <textarea
            value={sourceText}
            onChange={(e) => setSourceText(e.target.value)}
            rows={11}
            placeholder={t.summarizePlaceholder}
            className="w-full flex-1 resize-none bg-transparent text-sm sm:text-[15px] leading-relaxed text-white placeholder:text-slate-500 focus:outline-none"
          />
          <div className="flex items-center justify-between gap-3 pt-3 border-t border-white/[0.06]">
            <span className="text-xs text-slate-400 tabular-nums">
              {originalWords} {t.wordsLabel}
            </span>
            <div className="flex items-center gap-2">
              {sourceText && (
                <button
                  type="button"
                  onClick={() => {
                    setSourceText('');
                    setResult(null);
                    setError(null);
                  }}
                  className="min-h-[40px] px-3 rounded-xl text-xs font-medium text-slate-400 hover:text-white hover:bg-white/5"
                >
                  {t.clear}
                </button>
              )}
              <button
                type="button"
                onClick={handleSummarize}
                disabled={sourceText.trim().length < 20 || loading}
                className="inline-flex items-center gap-2 min-h-[42px] px-5 rounded-xl bg-gradient-to-r from-blue-600 to-violet-600 hover:from-blue-500 hover:to-violet-500 disabled:opacity-40 text-sm font-semibold text-white transition-all whitespace-nowrap"
              >
                {loading && <Loader2 className="w-4 h-4 animate-spin" />}
                <span>{loading ? t.generating : t.summarizeBtn}</span>
              </button>
            </div>
          </div>
        </div>

        {/* Summary Output */}
        <div className="rounded-2xl border border-white/[0.08] bg-[#0A101E] p-5 flex flex-col justify-between gap-4 min-h-[300px]">
          {loading ? (
            <div className="space-y-3 py-4 animate-pulse">
              <div className="h-4 bg-white/10 rounded w-4/5" />
              <div className="h-4 bg-white/10 rounded w-full" />
              <div className="h-4 bg-white/10 rounded w-3/4" />
              <div className="h-4 bg-white/10 rounded w-5/6 mt-4" />
            </div>
          ) : result ? (
            <div className="space-y-5">
              <div className="flex items-center justify-between gap-3 pb-3 border-b border-white/[0.06] text-xs text-slate-400">
                <span className="tabular-nums">
                  {summaryWords} {t.wordsLabel}
                  {reduction > 0 ? ` · ${reduction}% ${t.reductionLabel}` : ''}
                </span>
                <button
                  type="button"
                  onClick={handleCopy}
                  className="inline-flex items-center gap-1.5 text-slate-300 hover:text-white py-1 px-2 rounded-lg hover:bg-white/5"
                >
                  {copied ? (
                    <Check className="w-3.5 h-3.5 text-emerald-400" />
                  ) : (
                    <Copy className="w-3.5 h-3.5" />
                  )}
                  <span>{copied ? t.copied : t.copy}</span>
                </button>
              </div>

              <p className="text-[15px] leading-relaxed text-slate-100">{result.summary}</p>

              {result.keyPoints?.length > 0 && (
                <div className="space-y-2">
                  <h3 className="font-display text-sm font-semibold text-blue-300">
                    {t.keyTakeaways}
                  </h3>
                  <ul className="space-y-2 list-disc ps-5 text-sm text-slate-200">
                    {result.keyPoints.map((pt, idx) => (
                      <li key={idx} className="leading-relaxed">
                        {pt}
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {result.actionItems?.length > 0 && (
                <div className="space-y-2 pt-3 border-t border-white/[0.06]">
                  <h3 className="font-display text-sm font-semibold text-violet-300">
                    {t.actionItems}
                  </h3>
                  <ul className="space-y-1.5 list-disc ps-5 text-sm text-slate-300">
                    {result.actionItems.map((item, idx) => (
                      <li key={idx} className="leading-relaxed">
                        {item}
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          ) : (
            <div className="my-auto text-center text-sm text-slate-500 max-w-xs mx-auto">
              {t.summarizePlaceholder}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
