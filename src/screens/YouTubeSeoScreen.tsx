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

interface YouTubeSeoResult {
  titles: Array<{ title: string; angle: string }>;
  description: string;
  tags: string[];
  hashtags: string[];
  thumbnailHooks: string[];
}

interface YouTubeSeoScreenProps {
  t: TranslationStrings;
  language: LanguageCode;
}

export const YouTubeSeoScreen: React.FC<YouTubeSeoScreenProps> = ({ t, language }) => {
  const [topic, setTopic] = useState('');
  const [channelNiche, setChannelNiche] = useState('Tech & Education');
  const [targetAudience, setTargetAudience] = useState('');
  const [seoLanguage, setSeoLanguage] = useState(getLanguageMeta(language).name);
  const [result, setResult] = useState<YouTubeSeoResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<ApiErrorInfo | null>(null);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const handleGenerate = async () => {
    if (!topic.trim() || loading) return;
    setLoading(true);
    setError(null);

    try {
      const data = await postAiJson<YouTubeSeoResult>('/api/ai/youtube-seo', {
        topic,
        channelNiche,
        targetAudience: targetAudience.trim() || 'Global viewers',
        language: seoLanguage,
      });
      setResult(data);
    } catch (err) {
      if (err instanceof AiServiceError) {
        setError({ code: err.code, message: err.message });
      } else {
        setError({
          code: 'UPSTREAM_ERROR',
          message: 'Could not generate YouTube SEO kit. Please try again.',
        });
      }
    } finally {
      setLoading(false);
    }
  };

  const copyText = async (key: string, value: string) => {
    try {
      await navigator.clipboard.writeText(value);
      setCopiedKey(key);
      setTimeout(() => setCopiedKey(null), 1800);
    } catch {
      // Ignore
    }
  };

  return (
    <div className="max-w-5xl mx-auto space-y-6 pb-8">
      <div className="space-y-1">
        <h1 className="font-display text-2xl sm:text-3xl font-bold text-white">
          {t.navYoutube}
        </h1>
        <p className="text-sm text-slate-400">{t.descYoutube}</p>
      </div>

      {/* Form */}
      <div className="rounded-2xl border border-white/[0.08] bg-[#0D1424] p-5 space-y-4">
        <div>
          <label htmlFor="yt-topic" className="block text-xs font-medium text-slate-400 mb-1.5">
            {t.ytTopicLabel}
          </label>
          <textarea
            id="yt-topic"
            value={topic}
            onChange={(e) => setTopic(e.target.value)}
            rows={2}
            placeholder={t.ytTopicPlaceholder}
            className="w-full rounded-xl border border-white/10 bg-[#080D18] p-3.5 text-sm sm:text-[15px] text-white placeholder:text-slate-500 focus:border-blue-500 focus:outline-none resize-none"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div>
            <label htmlFor="yt-niche" className="block text-xs font-medium text-slate-400 mb-1.5">
              {t.ytNicheLabel}
            </label>
            <input
              id="yt-niche"
              type="text"
              value={channelNiche}
              onChange={(e) => setChannelNiche(e.target.value)}
              className="w-full min-h-[42px] rounded-xl border border-white/10 bg-[#080D18] px-3 text-sm text-white focus:border-blue-500 focus:outline-none"
            />
          </div>

          <div>
            <label htmlFor="yt-audience" className="block text-xs font-medium text-slate-400 mb-1.5">
              {t.audienceLabel}
            </label>
            <input
              id="yt-audience"
              type="text"
              value={targetAudience}
              onChange={(e) => setTargetAudience(e.target.value)}
              placeholder="Beginners, creators, students…"
              className="w-full min-h-[42px] rounded-xl border border-white/10 bg-[#080D18] px-3 text-sm text-white placeholder:text-slate-500 focus:border-blue-500 focus:outline-none"
            />
          </div>

          <div>
            <label htmlFor="yt-lang" className="block text-xs font-medium text-slate-400 mb-1.5">
              {t.targetLanguage}
            </label>
            <select
              id="yt-lang"
              value={seoLanguage}
              onChange={(e) => setSeoLanguage(e.target.value)}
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

        <div className="flex justify-end">
          <button
            type="button"
            onClick={handleGenerate}
            disabled={!topic.trim() || loading}
            className="inline-flex items-center gap-2 min-h-[44px] px-6 rounded-xl bg-gradient-to-r from-blue-600 to-violet-600 hover:from-blue-500 hover:to-violet-500 disabled:opacity-40 text-sm font-semibold text-white transition-all"
          >
            {loading && <Loader2 className="w-4 h-4 animate-spin" />}
            <span>{loading ? t.generating : t.ytGenerateBtn}</span>
          </button>
        </div>
      </div>

      {error && (
        <ErrorAlert
          error={error}
          rateLimitTitle={t.rateLimitTitle}
          errorTitle={t.errorTitle}
          retryLabel={t.retry}
          onRetry={handleGenerate}
        />
      )}

      {loading && (
        <div className="rounded-2xl border border-white/[0.08] bg-[#0A101E] p-8 flex items-center justify-center gap-3 text-sm text-slate-300">
          <Loader2 className="w-5 h-5 animate-spin text-blue-400" />
          <span>{t.generating}</span>
        </div>
      )}

      {result && !loading && (
        <div className="grid gap-6 lg:grid-cols-12">
          {/* Titles & Thumbnails */}
          <div className="lg:col-span-6 space-y-6">
            <section className="rounded-2xl border border-white/[0.08] bg-[#0D1424] p-5 space-y-3">
              <h2 className="font-display text-base font-semibold text-white">{t.ytTitles}</h2>
              <div className="divide-y divide-white/[0.06]">
                {result.titles?.map((item, idx) => (
                  <div key={idx} className="py-3 first:pt-1 last:pb-0 flex items-start justify-between gap-3">
                    <div className="space-y-1 min-w-0">
                      <p className="text-sm font-medium text-white leading-snug">{item.title}</p>
                      <p className="text-xs text-slate-400 tabular-nums">
                        {item.angle} · {item.title.length} chars
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => copyText(`title-${idx}`, item.title)}
                      className="min-h-[36px] min-w-[36px] rounded-lg text-slate-400 hover:text-white hover:bg-white/5 flex items-center justify-center shrink-0"
                      aria-label={t.copy}
                    >
                      {copiedKey === `title-${idx}` ? (
                        <Check className="w-4 h-4 text-emerald-400" />
                      ) : (
                        <Copy className="w-4 h-4" />
                      )}
                    </button>
                  </div>
                ))}
              </div>
            </section>

            <section className="rounded-2xl border border-white/[0.08] bg-[#0D1424] p-5 space-y-3">
              <h2 className="font-display text-base font-semibold text-white">{t.ytThumbnails}</h2>
              <ul className="space-y-2">
                {result.thumbnailHooks?.map((hook, idx) => (
                  <li
                    key={idx}
                    className="flex items-center justify-between gap-3 py-2 border-b border-white/[0.05] last:border-b-0 text-sm text-slate-200"
                  >
                    <span className="font-display font-semibold tracking-tight">{hook}</span>
                    <button
                      type="button"
                      onClick={() => copyText(`thumb-${idx}`, hook)}
                      className="text-xs text-slate-400 hover:text-white py-1 px-2"
                    >
                      {copiedKey === `thumb-${idx}` ? t.copied : t.copy}
                    </button>
                  </li>
                ))}
              </ul>
            </section>
          </div>

          {/* Description, Tags, Hashtags */}
          <div className="lg:col-span-6 space-y-6">
            <section className="rounded-2xl border border-white/[0.08] bg-[#0D1424] p-5 space-y-3">
              <div className="flex items-center justify-between gap-3">
                <h2 className="font-display text-base font-semibold text-white">
                  {t.ytDescription}
                </h2>
                <button
                  type="button"
                  onClick={() => copyText('desc', result.description)}
                  className="inline-flex items-center gap-1.5 text-xs text-slate-300 hover:text-white py-1 px-2.5 rounded-lg hover:bg-white/5"
                >
                  {copiedKey === 'desc' ? (
                    <Check className="w-3.5 h-3.5 text-emerald-400" />
                  ) : (
                    <Copy className="w-3.5 h-3.5" />
                  )}
                  <span>{copiedKey === 'desc' ? t.copied : t.copy}</span>
                </button>
              </div>
              <p className="text-sm text-slate-200 leading-relaxed whitespace-pre-wrap">
                {result.description}
              </p>
            </section>

            <section className="rounded-2xl border border-white/[0.08] bg-[#0D1424] p-5 space-y-4">
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-3">
                  <h2 className="font-display text-base font-semibold text-white">{t.ytTags}</h2>
                  <button
                    type="button"
                    onClick={() => copyText('tags', (result.tags ?? []).join(', '))}
                    className="inline-flex items-center gap-1.5 text-xs text-slate-300 hover:text-white py-1 px-2.5 rounded-lg hover:bg-white/5"
                  >
                    {copiedKey === 'tags' ? (
                      <Check className="w-3.5 h-3.5 text-emerald-400" />
                    ) : (
                      <Copy className="w-3.5 h-3.5" />
                    )}
                    <span>{copiedKey === 'tags' ? t.copied : t.copyAll}</span>
                  </button>
                </div>
                <p className="text-sm text-slate-300 leading-relaxed font-mono">
                  {(result.tags ?? []).join(', ')}
                </p>
              </div>

              <div className="pt-4 border-t border-white/[0.06] space-y-2">
                <div className="flex items-center justify-between gap-3">
                  <h2 className="font-display text-base font-semibold text-white">
                    {t.ytHashtags}
                  </h2>
                  <button
                    type="button"
                    onClick={() => copyText('hashtags', (result.hashtags ?? []).join(' '))}
                    className="inline-flex items-center gap-1.5 text-xs text-slate-300 hover:text-white py-1 px-2.5 rounded-lg hover:bg-white/5"
                  >
                    {copiedKey === 'hashtags' ? (
                      <Check className="w-3.5 h-3.5 text-emerald-400" />
                    ) : (
                      <Copy className="w-3.5 h-3.5" />
                    )}
                    <span>{copiedKey === 'hashtags' ? t.copied : t.copyAll}</span>
                  </button>
                </div>
                <p className="text-sm text-blue-300 leading-relaxed">
                  {(result.hashtags ?? []).join('  ')}
                </p>
              </div>
            </section>
          </div>
        </div>
      )}
    </div>
  );
};
