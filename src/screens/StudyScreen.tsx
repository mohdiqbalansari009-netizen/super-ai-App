import React, { useRef, useState } from 'react';
import { Check, Copy, Eye, EyeOff, Loader2, Square } from 'lucide-react';
import { ErrorAlert } from '../components/ErrorAlert';
import { MarkdownRenderer } from '../components/MarkdownRenderer';
import {
  getLanguageMeta,
  SUPPORTED_LANGUAGES,
  type LanguageCode,
  type TranslationStrings,
} from '../i18n/translations';
import { AiServiceError, postAiJson, streamAiText, type ApiErrorInfo } from '../services/aiClient';

type StudyMode = 'explain' | 'solve' | 'flashcards' | 'notes';

interface Flashcard {
  question: string;
  answer: string;
  hint: string;
}

interface FlashcardDeck {
  title: string;
  cards: Flashcard[];
}

interface StudyScreenProps {
  t: TranslationStrings;
  language: LanguageCode;
}

const LEVELS = ['Beginner', 'High School', 'University', 'Professional'];
const SUBJECTS = [
  'General',
  'Mathematics',
  'Physics & Science',
  'Computer Science',
  'Biology & Medicine',
  'History & Social Studies',
  'Languages',
  'Economics & Business',
];

export const StudyScreen: React.FC<StudyScreenProps> = ({ t, language }) => {
  const [mode, setMode] = useState<StudyMode>('explain');
  const [level, setLevel] = useState(LEVELS[1]);
  const [subject, setSubject] = useState(SUBJECTS[0]);
  const [studyLanguage, setStudyLanguage] = useState(getLanguageMeta(language).name);
  const [topic, setTopic] = useState('');
  const [markdownOutput, setMarkdownOutput] = useState('');
  const [deck, setDeck] = useState<FlashcardDeck | null>(null);
  const [revealedCards, setRevealedCards] = useState<Record<number, boolean>>({});
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<ApiErrorInfo | null>(null);
  const [copied, setCopied] = useState(false);

  const abortRef = useRef<AbortController | null>(null);

  const modes: Array<{ id: StudyMode; label: string }> = [
    { id: 'explain', label: t.studyModeExplain },
    { id: 'solve', label: t.studyModeSolve },
    { id: 'flashcards', label: t.studyModeFlashcards },
    { id: 'notes', label: t.studyModeNotes },
  ];

  const handleRun = async () => {
    if (!topic.trim() || loading) return;
    setLoading(true);
    setError(null);
    setMarkdownOutput('');
    setDeck(null);
    setRevealedCards({});

    const controller = new AbortController();
    abortRef.current = controller;

    try {
      if (mode === 'flashcards') {
        const data = await postAiJson<FlashcardDeck>(
          '/api/ai/study',
          { mode, topic, level, subject, language: studyLanguage },
          controller.signal
        );
        setDeck(data);
      } else {
        await streamAiText(
          '/api/ai/study',
          { mode, topic, level, subject, language: studyLanguage },
          (chunk) => setMarkdownOutput((prev) => prev + chunk),
          controller.signal
        );
      }
    } catch (err) {
      if (!(err instanceof DOMException && err.name === 'AbortError')) {
        if (err instanceof AiServiceError) {
          setError({ code: err.code, message: err.message });
        } else {
          setError({
            code: 'UPSTREAM_ERROR',
            message: 'Unable to complete the study session right now. Please try again.',
          });
        }
      }
    } finally {
      setLoading(false);
      abortRef.current = null;
    }
  };

  const toggleCard = (idx: number) => {
    setRevealedCards((prev) => ({ ...prev, [idx]: !prev[idx] }));
  };

  const handleCopy = async () => {
    const text =
      markdownOutput ||
      (deck
        ? `${deck.title}\n\n${deck.cards
            .map((c, i) => `Q${i + 1}: ${c.question}\nA${i + 1}: ${c.answer}`)
            .join('\n\n')}`
        : '');
    if (!text) return;
    try {
      await navigator.clipboard.writeText(text);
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
          {t.navStudy}
        </h1>
        <p className="text-sm text-slate-400">{t.descStudy}</p>
      </div>

      {/* Mode & Input Panel */}
      <div className="rounded-2xl border border-white/[0.08] bg-[#0D1424] p-5 space-y-4">
        <div className="flex flex-wrap gap-1.5 p-1 rounded-xl bg-[#080D18] border border-white/[0.06]">
          {modes.map((m) => (
            <button
              key={m.id}
              type="button"
              onClick={() => setMode(m.id)}
              className={`flex-1 min-w-[110px] min-h-[40px] px-3 py-2 rounded-lg text-xs sm:text-sm font-medium transition-colors whitespace-nowrap ${
                mode === m.id
                  ? 'bg-blue-600 text-white shadow-sm'
                  : 'text-slate-300 hover:text-white hover:bg-white/[0.04]'
              }`}
            >
              {m.label}
            </button>
          ))}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div>
            <label htmlFor="study-subject" className="block text-xs font-medium text-slate-400 mb-1.5">
              {t.studySubjectLabel}
            </label>
            <select
              id="study-subject"
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              className="w-full min-h-[42px] rounded-xl border border-white/10 bg-[#080D18] px-3 text-sm text-white focus:border-blue-500 focus:outline-none"
            >
              {SUBJECTS.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="study-level" className="block text-xs font-medium text-slate-400 mb-1.5">
              {t.studyLevelLabel}
            </label>
            <select
              id="study-level"
              value={level}
              onChange={(e) => setLevel(e.target.value)}
              className="w-full min-h-[42px] rounded-xl border border-white/10 bg-[#080D18] px-3 text-sm text-white focus:border-blue-500 focus:outline-none"
            >
              {LEVELS.map((l) => (
                <option key={l} value={l}>
                  {l}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="study-lang" className="block text-xs font-medium text-slate-400 mb-1.5">
              {t.targetLanguage}
            </label>
            <select
              id="study-lang"
              value={studyLanguage}
              onChange={(e) => setStudyLanguage(e.target.value)}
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

        <textarea
          value={topic}
          onChange={(e) => setTopic(e.target.value)}
          rows={3}
          placeholder={t.studyPlaceholder}
          className="w-full rounded-xl border border-white/10 bg-[#080D18] p-3.5 text-sm sm:text-[15px] text-white placeholder:text-slate-500 focus:border-blue-500 focus:outline-none resize-none"
        />

        <div className="flex justify-end">
          {loading ? (
            <button
              type="button"
              onClick={() => abortRef.current?.abort()}
              className="min-h-[44px] px-5 rounded-xl bg-rose-600 hover:bg-rose-500 text-sm font-semibold text-white inline-flex items-center gap-2 transition-colors"
            >
              <Square className="w-4 h-4 fill-current" />
              <span>{t.stop}</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={handleRun}
              disabled={!topic.trim()}
              className="min-h-[44px] px-6 rounded-xl bg-gradient-to-r from-blue-600 to-violet-600 hover:from-blue-500 hover:to-violet-500 disabled:opacity-40 text-sm font-semibold text-white inline-flex items-center gap-2 transition-all"
            >
              <span>{t.studyBtn}</span>
            </button>
          )}
        </div>
      </div>

      {error && (
        <ErrorAlert
          error={error}
          rateLimitTitle={t.rateLimitTitle}
          errorTitle={t.errorTitle}
          retryLabel={t.retry}
          onRetry={handleRun}
        />
      )}

      {/* Results */}
      {loading && !markdownOutput && !deck && (
        <div className="rounded-2xl border border-white/[0.08] bg-[#0A101E] p-8 flex items-center justify-center gap-3 text-sm text-slate-300">
          <Loader2 className="w-5 h-5 animate-spin text-blue-400" />
          <span>{t.generating}</span>
        </div>
      )}

      {markdownOutput && (
        <div className="rounded-2xl border border-white/[0.08] bg-[#0A101E] p-5 sm:p-6">
          <div className="flex items-center justify-between gap-2 pb-3 mb-4 border-b border-white/[0.06] text-xs text-slate-400">
            <span>
              {subject} · {level}
            </span>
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
          </div>
          <MarkdownRenderer content={markdownOutput} />
        </div>
      )}

      {deck && deck.cards?.length > 0 && (
        <div className="space-y-4">
          <div className="flex items-center justify-between gap-4">
            <h2 className="font-display text-lg font-semibold text-white">
              {deck.title}
            </h2>
            <button
              type="button"
              onClick={handleCopy}
              className="inline-flex items-center gap-1.5 text-xs text-slate-300 hover:text-white py-1.5 px-3 rounded-lg border border-white/10 bg-white/[0.03] hover:bg-white/[0.07] transition-colors"
            >
              {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copied ? t.copied : t.copyAll}</span>
            </button>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            {deck.cards.map((card, idx) => {
              const isRevealed = Boolean(revealedCards[idx]);
              return (
                <div
                  key={idx}
                  className="rounded-2xl border border-white/[0.08] bg-[#0D1424] p-5 flex flex-col justify-between gap-4"
                >
                  <div className="space-y-2.5">
                    <p className="text-xs font-mono text-blue-300 tabular-nums">
                      0{idx + 1} / 0{deck.cards.length}
                    </p>
                    <h3 className="font-display text-base font-semibold text-white leading-snug">
                      {card.question}
                    </h3>
                    {card.hint && !isRevealed && (
                      <p className="text-xs text-slate-400">{card.hint}</p>
                    )}
                    {isRevealed && (
                      <div className="pt-3 mt-3 border-t border-white/[0.08] text-sm text-slate-200 leading-relaxed">
                        {card.answer}
                      </div>
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={() => toggleCard(idx)}
                    className="inline-flex items-center justify-center gap-2 min-h-[40px] w-full rounded-xl bg-white/[0.05] hover:bg-white/[0.1] text-xs font-medium text-white transition-colors"
                  >
                    {isRevealed ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    <span>{isRevealed ? t.hideAnswer : t.revealAnswer}</span>
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};
