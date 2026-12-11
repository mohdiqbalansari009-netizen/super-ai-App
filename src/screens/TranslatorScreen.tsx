import React, { useState } from 'react';
import { ArrowLeftRight, Check, Copy, Loader2 } from 'lucide-react';
import { ErrorAlert } from '../components/ErrorAlert';
import {
  SUPPORTED_LANGUAGES,
  type LanguageCode,
  type TranslationStrings,
} from '../i18n/translations';
import { AiServiceError, postAiJson, type ApiErrorInfo } from '../services/aiClient';

interface TranslateResult {
  translatedText: string;
  detectedLanguage: string;
  transliteration: string;
  notes: string;
}

interface TranslatorScreenProps {
  t: TranslationStrings;
  language: LanguageCode;
}

const EXTRA_LANGUAGES = [
  'English',
  'Hindi',
  'Urdu',
  'Arabic',
  'Spanish',
  'French',
  'German',
  'Portuguese',
  'Japanese',
  'Chinese (Simplified)',
  'Korean',
  'Russian',
  'Turkish',
  'Italian',
  'Indonesian',
  'Bengali',
];

const TONES = ['Natural', 'Formal', 'Casual', 'Business'];

export const TranslatorScreen: React.FC<TranslatorScreenProps> = ({ t, language }) => {
  const defaultTarget =
    language === 'en'
      ? 'Hindi'
      : SUPPORTED_LANGUAGES.find((l) => l.code === language)?.name ?? 'English';

  const [sourceLang, setSourceLang] = useState('Auto-detect');
  const [targetLang, setTargetLang] = useState(defaultTarget);
  const [tone, setTone] = useState('Natural');
  const [includeTransliteration, setIncludeTransliteration] = useState(true);
  const [sourceText, setSourceText] = useState('');
  const [result, setResult] = useState<TranslateResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<ApiErrorInfo | null>(null);
  const [copied, setCopied] = useState(false);

  const handleTranslate = async () => {
    if (!sourceText.trim() || loading) return;
    setLoading(true);
    setError(null);

    try {
      const data = await postAiJson<TranslateResult>('/api/ai/translate', {
        text: sourceText,
        sourceLang,
        targetLang,
        tone,
        includeTransliteration,
      });
      setResult(data);
    } catch (err) {
      if (err instanceof AiServiceError) {
        setError({ code: err.code, message: err.message });
      } else {
        setError({
          code: 'UPSTREAM_ERROR',
          message: 'Translation failed. Please try again.',
        });
      }
    } finally {
      setLoading(false);
    }
  };

  const handleSwap = () => {
    if (sourceLang === 'Auto-detect') {
      if (result?.detectedLanguage && EXTRA_LANGUAGES.includes(result.detectedLanguage)) {
        setSourceLang(targetLang);
        setTargetLang(result.detectedLanguage);
      } else {
        setSourceLang(targetLang);
        setTargetLang('English');
      }
    } else {
      const prevSource = sourceLang;
      setSourceLang(targetLang);
      setTargetLang(prevSource);
    }
    if (result?.translatedText) {
      setSourceText(result.translatedText);
      setResult(null);
    }
  };

  const handleCopy = async () => {
    if (!result?.translatedText) return;
    try {
      await navigator.clipboard.writeText(result.translatedText);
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
          {t.navTranslate}
        </h1>
        <p className="text-sm text-slate-400">{t.descTranslate}</p>
      </div>

      {/* Controls Bar */}
      <div className="rounded-2xl border border-white/[0.08] bg-[#0D1424] p-4 space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-[1fr_auto_1fr] items-end gap-3">
          <div>
            <label htmlFor="src-lang" className="block text-xs font-medium text-slate-400 mb-1.5">
              {t.sourceLanguage}
            </label>
            <select
              id="src-lang"
              value={sourceLang}
              onChange={(e) => setSourceLang(e.target.value)}
              className="w-full min-h-[44px] rounded-xl border border-white/10 bg-[#080D18] px-3.5 text-sm text-white focus:border-blue-500 focus:outline-none"
            >
              <option value="Auto-detect">{t.autoDetect}</option>
              {EXTRA_LANGUAGES.map((l) => (
                <option key={l} value={l}>
                  {l}
                </option>
              ))}
            </select>
          </div>

          <button
            type="button"
            onClick={handleSwap}
            aria-label={t.swapLanguages}
            title={t.swapLanguages}
            className="min-h-[44px] min-w-[44px] rounded-xl border border-white/10 bg-white/[0.04] hover:bg-white/[0.08] text-slate-200 flex items-center justify-center transition-colors mx-auto"
          >
            <ArrowLeftRight className="w-4 h-4" />
          </button>

          <div>
            <label htmlFor="tgt-lang" className="block text-xs font-medium text-slate-400 mb-1.5">
              {t.targetLanguage}
            </label>
            <select
              id="tgt-lang"
              value={targetLang}
              onChange={(e) => setTargetLang(e.target.value)}
              className="w-full min-h-[44px] rounded-xl border border-white/10 bg-[#080D18] px-3.5 text-sm text-white focus:border-blue-500 focus:outline-none"
            >
              {EXTRA_LANGUAGES.map((l) => (
                <option key={l} value={l}>
                  {l}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-4 pt-2 border-t border-white/[0.06]">
          <div className="flex items-center gap-1.5 flex-wrap">
            <span className="text-xs text-slate-400 me-1">{t.toneLabel}:</span>
            {TONES.map((item) => (
              <button
                key={item}
                type="button"
                onClick={() => setTone(item)}
                className={`px-3 py-1.5 min-h-[36px] rounded-lg text-xs font-medium transition-colors whitespace-nowrap ${
                  tone === item
                    ? 'bg-blue-600 text-white'
                    : 'bg-white/[0.04] text-slate-300 hover:bg-white/[0.08]'
                }`}
              >
                {item}
              </button>
            ))}
          </div>

          <label className="inline-flex items-center gap-2 text-xs sm:text-sm text-slate-300 cursor-pointer select-none">
            <input
              type="checkbox"
              checked={includeTransliteration}
              onChange={(e) => setIncludeTransliteration(e.target.checked)}
              className="w-4 h-4 rounded accent-blue-500"
            />
            <span>{t.transliterationLabel}</span>
          </label>
        </div>
      </div>

      {error && (
        <ErrorAlert
          error={error}
          rateLimitTitle={t.rateLimitTitle}
          errorTitle={t.errorTitle}
          retryLabel={t.retry}
          onRetry={handleTranslate}
        />
      )}

      {/* Dual Pane Input / Output */}
      <div className="grid gap-4 lg:grid-cols-2">
        <div className="rounded-2xl border border-white/[0.08] bg-[#0D1424] p-4 flex flex-col gap-3">
          <textarea
            value={sourceText}
            onChange={(e) => setSourceText(e.target.value)}
            rows={7}
            placeholder={t.sourcePlaceholder}
            className="w-full flex-1 resize-none bg-transparent text-[15px] leading-relaxed text-white placeholder:text-slate-500 focus:outline-none"
          />
          <div className="flex items-center justify-between gap-3 pt-3 border-t border-white/[0.06]">
            <span className="text-xs text-slate-400 tabular-nums">
              {sourceText.length} / 8000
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
                  className="min-h-[40px] px-3 rounded-xl text-xs font-medium text-slate-400 hover:text-white hover:bg-white/5 transition-colors"
                >
                  {t.clear}
                </button>
              )}
              <button
                type="button"
                onClick={handleTranslate}
                disabled={!sourceText.trim() || loading}
                className="inline-flex items-center gap-2 min-h-[42px] px-5 rounded-xl bg-gradient-to-r from-blue-600 to-violet-600 hover:from-blue-500 hover:to-violet-500 disabled:opacity-40 text-sm font-semibold text-white transition-all whitespace-nowrap"
              >
                {loading && <Loader2 className="w-4 h-4 animate-spin" />}
                <span>{loading ? t.translating : t.translateBtn}</span>
              </button>
            </div>
          </div>
        </div>

        <div className="rounded-2xl border border-white/[0.08] bg-[#0A101E] p-4 flex flex-col justify-between gap-4 min-h-[240px]">
          {loading ? (
            <div className="space-y-3 py-2 animate-pulse">
              <div className="h-4 bg-white/10 rounded w-3/4" />
              <div className="h-4 bg-white/10 rounded w-full" />
              <div className="h-4 bg-white/10 rounded w-5/6" />
            </div>
          ) : result ? (
            <div className="space-y-4">
              <div className="flex items-center justify-between gap-2 text-xs text-slate-400">
                <span>
                  {result.detectedLanguage} → {targetLang}
                </span>
                <button
                  type="button"
                  onClick={handleCopy}
                  className="inline-flex items-center gap-1.5 text-slate-300 hover:text-white py-1 px-2 rounded-lg hover:bg-white/5 transition-colors"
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
              </div>
              <p className="text-base leading-relaxed text-white whitespace-pre-wrap break-words">
                {result.translatedText}
              </p>
              {result.transliteration && (
                <div className="pt-3 border-t border-white/[0.06]">
                  <p className="text-xs text-slate-400 mb-1">{t.transliterationLabel}</p>
                  <p className="text-sm text-blue-200/90 leading-relaxed">
                    {result.transliteration}
                  </p>
                </div>
              )}
              {result.notes && (
                <p className="text-xs text-slate-400 pt-2 border-t border-white/[0.06]">
                  {result.notes}
                </p>
              )}
            </div>
          ) : (
            <div className="flex-1 flex items-center justify-center text-sm text-slate-500">
              {t.translationOutput}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
