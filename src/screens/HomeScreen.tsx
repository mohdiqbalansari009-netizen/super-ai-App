import React from 'react';
import {
  ArrowRight,
  BookOpen,
  FileText,
  Globe,
  Image as ImageIcon,
  Languages,
  MessageSquare,
  Mic,
  PenTool,
  Youtube,
} from 'lucide-react';
import {
  SUPPORTED_LANGUAGES,
  type LanguageCode,
  type TranslationStrings,
} from '../i18n/translations';
import type { AppScreen } from '../types/navigation';

interface HomeScreenProps {
  t: TranslationStrings;
  language: LanguageCode;
  onSelectLanguage: (code: LanguageCode) => void;
  onNavigate: (screen: AppScreen) => void;
}

export const HomeScreen: React.FC<HomeScreenProps> = ({
  t,
  language,
  onSelectLanguage,
  onNavigate,
}) => {
  const activeTools: Array<{
    id: AppScreen;
    title: string;
    description: string;
    icon: React.ComponentType<{ className?: string }>;
    accentClass: string;
  }> = [
    {
      id: 'chat',
      title: t.navChat,
      description: t.descChat,
      icon: MessageSquare,
      accentClass: 'text-blue-400 bg-blue-500/12 border-blue-500/20',
    },
    {
      id: 'translate',
      title: t.navTranslate,
      description: t.descTranslate,
      icon: Languages,
      accentClass: 'text-violet-400 bg-violet-500/12 border-violet-500/20',
    },
    {
      id: 'writer',
      title: t.navWriter,
      description: t.descWriter,
      icon: PenTool,
      accentClass: 'text-sky-400 bg-sky-500/12 border-sky-500/20',
    },
    {
      id: 'study',
      title: t.navStudy,
      description: t.descStudy,
      icon: BookOpen,
      accentClass: 'text-indigo-400 bg-indigo-500/12 border-indigo-500/20',
    },
    {
      id: 'youtube',
      title: t.navYoutube,
      description: t.descYoutube,
      icon: Youtube,
      accentClass: 'text-purple-400 bg-purple-500/12 border-purple-500/20',
    },
    {
      id: 'summarize',
      title: t.navSummarize,
      description: t.descSummarize,
      icon: FileText,
      accentClass: 'text-blue-300 bg-blue-500/12 border-blue-500/20',
    },
  ];

  const previewTools: Array<{
    id: AppScreen;
    title: string;
    description: string;
    icon: React.ComponentType<{ className?: string }>;
  }> = [
    {
      id: 'image',
      title: t.navImage,
      description: t.descImage,
      icon: ImageIcon,
    },
    {
      id: 'voice',
      title: t.navVoice,
      description: t.descVoice,
      icon: Mic,
    },
  ];

  return (
    <div className="space-y-10 pb-8">
      {/* Hero section */}
      <section className="relative overflow-hidden rounded-3xl border border-white/[0.08] bg-gradient-to-br from-[#0F182D] via-[#0B1120] to-[#121029] p-6 sm:p-8 lg:p-10">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-24 -end-24 h-72 w-72 rounded-full bg-violet-600/20 blur-3xl"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-24 -start-24 h-72 w-72 rounded-full bg-blue-600/15 blur-3xl"
        />

        <div className="relative grid gap-8 lg:grid-cols-12 lg:items-center">
          <div className="lg:col-span-7 space-y-5">
            <p className="text-xs sm:text-sm font-medium text-blue-300 tracking-wide">
              {t.tagline}
            </p>
            <h1 className="font-display text-3xl sm:text-4xl lg:text-[2.75rem] font-bold tracking-tight text-white leading-[1.15] text-balance">
              {t.heroTitle}
            </h1>
            <p className="text-sm sm:text-base text-slate-300 leading-relaxed max-w-2xl">
              {t.heroSubtitle}
            </p>
            <div className="flex flex-wrap items-center gap-3 pt-1">
              <button
                type="button"
                onClick={() => onNavigate('chat')}
                className="inline-flex items-center justify-center gap-2 min-h-[46px] px-6 py-2.5 rounded-xl bg-gradient-to-r from-blue-600 to-violet-600 hover:from-blue-500 hover:to-violet-500 text-sm font-semibold text-white shadow-lg shadow-blue-950/40 transition-all active:scale-[0.98] whitespace-nowrap"
              >
                <span>{t.startChat}</span>
                <ArrowRight className="w-4 h-4 rtl:rotate-180" />
              </button>
              <a
                href="#active-tools"
                className="inline-flex items-center justify-center min-h-[46px] px-5 py-2.5 rounded-xl border border-white/12 bg-white/[0.04] hover:bg-white/[0.08] text-sm font-medium text-slate-200 transition-colors whitespace-nowrap"
              >
                {t.exploreTools}
              </a>
            </div>
          </div>

          {/* Home Screen Language Selector */}
          <div className="lg:col-span-5 border-t border-white/[0.08] pt-6 lg:border-t-0 lg:border-s lg:pt-0 lg:ps-8">
            <div className="flex items-center gap-2 text-sm font-semibold text-white mb-3">
              <Globe className="w-4 h-4 text-blue-400 shrink-0" />
              <span>{t.selectLanguage}</span>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-2 gap-2">
              {SUPPORTED_LANGUAGES.map((lang) => {
                const active = lang.code === language;
                return (
                  <button
                    key={lang.code}
                    type="button"
                    onClick={() => onSelectLanguage(lang.code)}
                    aria-pressed={active}
                    className={`min-h-[44px] px-3.5 py-2 rounded-xl text-start transition-colors flex items-center justify-between gap-2 border ${
                      active
                        ? 'bg-blue-600/20 border-blue-500/50 text-white font-semibold'
                        : 'bg-white/[0.02] border-white/[0.07] text-slate-300 hover:bg-white/[0.06] hover:text-white'
                    }`}
                  >
                    <span className="text-sm truncate">{lang.nativeName}</span>
                    <span className="text-[11px] text-slate-400 shrink-0 font-mono uppercase">
                      {lang.code}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      {/* Active Working AI Tools */}
      <section id="active-tools" className="space-y-4">
        <div className="flex items-baseline justify-between gap-4">
          <h2 className="font-display text-xl sm:text-2xl font-bold text-white">
            {t.sectionActiveTools}
          </h2>
          <p className="text-xs sm:text-sm text-slate-400 tabular-nums">6 / 8</p>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {activeTools.map((tool) => {
            const Icon = tool.icon;
            return (
              <button
                key={tool.id}
                type="button"
                onClick={() => onNavigate(tool.id)}
                className="group text-start rounded-2xl border border-white/[0.08] bg-[#0D1424] hover:bg-[#111B30] hover:border-blue-500/35 p-5 sm:p-6 transition-all flex flex-col justify-between gap-5 min-h-[164px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
              >
                <div className="space-y-3.5">
                  <div className="flex items-center justify-between gap-3">
                    <div
                      className={`w-10 h-10 rounded-xl border flex items-center justify-center shrink-0 ${tool.accentClass}`}
                    >
                      <Icon className="w-5 h-5" />
                    </div>
                    <span className="text-xs font-medium text-blue-300/90">
                      {t.statusReady}
                    </span>
                  </div>
                  <div className="space-y-1.5">
                    <h3 className="font-display text-lg font-semibold text-white group-hover:text-blue-200 transition-colors">
                      {tool.title}
                    </h3>
                    <p className="text-sm text-slate-400 leading-relaxed">
                      {tool.description}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-1.5 text-xs font-medium text-slate-300 group-hover:text-white transition-colors">
                  <span>{tool.title}</span>
                  <ArrowRight className="w-3.5 h-3.5 transition-transform group-hover:translate-x-0.5 rtl:rotate-180 rtl:group-hover:-translate-x-0.5" />
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Clearly Marked Upcoming Integrations */}
      <section className="space-y-4">
        <div className="flex items-baseline justify-between gap-4">
          <h2 className="font-display text-lg sm:text-xl font-semibold text-slate-200">
            {t.sectionUpcomingTools}
          </h2>
          <p className="text-xs sm:text-sm text-slate-500">{t.statusPreview}</p>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          {previewTools.map((tool) => {
            const Icon = tool.icon;
            return (
              <button
                key={tool.id}
                type="button"
                onClick={() => onNavigate(tool.id)}
                className="group text-start rounded-2xl border border-white/[0.06] bg-[#0A101D] hover:bg-[#0E1626] hover:border-violet-500/30 p-5 transition-colors flex items-start gap-4 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-500"
              >
                <div className="w-10 h-10 rounded-xl border border-white/10 bg-white/[0.03] flex items-center justify-center text-slate-400 group-hover:text-violet-300 shrink-0 mt-0.5">
                  <Icon className="w-5 h-5" />
                </div>
                <div className="space-y-1.5 flex-1 min-w-0">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="font-display text-base font-semibold text-slate-200 group-hover:text-white">
                      {tool.title}
                    </h3>
                    <span className="text-xs text-violet-300/80 whitespace-nowrap shrink-0">
                      {t.statusPreview}
                    </span>
                  </div>
                  <p className="text-sm text-slate-400 leading-relaxed">
                    {tool.description}
                  </p>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Quiet Footer */}
      <footer className="pt-4 border-t border-white/[0.07] flex flex-col sm:flex-row sm:items-center justify-between gap-4 text-xs text-slate-400">
        <p>© {new Date().getFullYear()} SUPER AI APP · {t.tagline}</p>
        <div className="flex items-center gap-5">
          <button
            type="button"
            onClick={() => onNavigate('privacy')}
            className="hover:text-white transition-colors py-1"
          >
            {t.navPrivacy}
          </button>
          <button
            type="button"
            onClick={() => onNavigate('terms')}
            className="hover:text-white transition-colors py-1"
          >
            {t.navTerms}
          </button>
        </div>
      </footer>
    </div>
  );
};
