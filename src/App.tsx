import React, { useEffect, useState } from 'react';
import {
  BookOpen,
  FileText,
  Globe,
  Home,
  Image as ImageIcon,
  Languages,
  LayoutGrid,
  MessageSquare,
  Mic,
  PenTool,
  Shield,
  X,
  Youtube,
} from 'lucide-react';
import { OfflineIndicator } from './components/OfflineIndicator';
import { PWAInstallButton } from './components/PWAInstallButton';
import {
  getLanguageMeta,
  SUPPORTED_LANGUAGES,
  TRANSLATIONS,
  type LanguageCode,
} from './i18n/translations';
import { ChatScreen } from './screens/ChatScreen';
import { HomeScreen } from './screens/HomeScreen';
import { ImageStudioPreviewScreen } from './screens/ImageStudioPreviewScreen';
import { LegalScreen } from './screens/LegalScreen';
import { StudyScreen } from './screens/StudyScreen';
import { SummarizerScreen } from './screens/SummarizerScreen';
import { TranslatorScreen } from './screens/TranslatorScreen';
import { VoiceAssistantPreviewScreen } from './screens/VoiceAssistantPreviewScreen';
import { WriterScreen } from './screens/WriterScreen';
import { YouTubeSeoScreen } from './screens/YouTubeSeoScreen';
import type { AppScreen } from './types/navigation';

const LANG_STORAGE_KEY = 'superai_ui_lang_v1';

function getInitialLanguage(): LanguageCode {
  try {
    const saved = localStorage.getItem(LANG_STORAGE_KEY) as LanguageCode | null;
    if (saved && saved in TRANSLATIONS) return saved;
  } catch {
    // Ignore storage errors
  }
  return 'en';
}

export default function App() {
  const [screen, setScreen] = useState<AppScreen>('home');
  const [language, setLanguage] = useState<LanguageCode>(getInitialLanguage);
  const [mobileToolsOpen, setMobileToolsOpen] = useState(false);
  const [chatPrefill, setChatPrefill] = useState<string>('');

  const t = TRANSLATIONS[language];
  const langMeta = getLanguageMeta(language);

  useEffect(() => {
    document.documentElement.lang = language;
    document.documentElement.dir = langMeta.rtl ? 'rtl' : 'ltr';
    try {
      localStorage.setItem(LANG_STORAGE_KEY, language);
    } catch {
      // Ignore
    }
  }, [language, langMeta.rtl]);

  const navigate = (next: AppScreen) => {
    setScreen(next);
    setMobileToolsOpen(false);
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
  };

  const handleRefinePromptInChat = (prompt: string) => {
    setChatPrefill(prompt);
    navigate('chat');
  };

  const activeToolNav: Array<{
    id: AppScreen;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
  }> = [
    { id: 'home', label: t.navHome, icon: Home },
    { id: 'chat', label: t.navChat, icon: MessageSquare },
    { id: 'translate', label: t.navTranslate, icon: Languages },
    { id: 'writer', label: t.navWriter, icon: PenTool },
    { id: 'study', label: t.navStudy, icon: BookOpen },
    { id: 'youtube', label: t.navYoutube, icon: Youtube },
    { id: 'summarize', label: t.navSummarize, icon: FileText },
  ];

  const previewNav: Array<{
    id: AppScreen;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
  }> = [
    { id: 'image', label: t.navImage, icon: ImageIcon },
    { id: 'voice', label: t.navVoice, icon: Mic },
  ];

  const screenTitleMap: Record<AppScreen, string> = {
    home: t.navHome,
    chat: t.navChat,
    translate: t.navTranslate,
    writer: t.navWriter,
    study: t.navStudy,
    youtube: t.navYoutube,
    summarize: t.navSummarize,
    image: t.navImage,
    voice: t.navVoice,
    privacy: t.navPrivacy,
    terms: t.navTerms,
  };

  return (
    <div className="min-h-dvh bg-[#070B14] text-slate-100 flex">
      {/* Desktop Left Sidebar */}
      <aside className="hidden lg:flex lg:flex-col lg:w-64 lg:fixed lg:inset-y-0 lg:start-0 border-e border-white/[0.08] bg-[#0A0F1C] z-30">
        <div className="h-16 px-5 flex items-center gap-3 border-b border-white/[0.08] shrink-0">
          <button
            type="button"
            onClick={() => navigate('home')}
            className="flex items-center gap-3 text-start focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 rounded-lg"
          >
            <img
              src="/pwa-192x192.png"
              alt="SUPER AI APP"
              referrerPolicy="no-referrer"
              className="w-8 h-8 rounded-lg object-cover shrink-0"
            />
            <span className="font-display text-base font-bold tracking-tight text-white whitespace-nowrap">
              {t.appName}
            </span>
          </button>
        </div>

        <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-6" aria-label="Primary Navigation">
          <div className="space-y-1">
            {activeToolNav.map((item) => {
              const Icon = item.icon;
              const isActive = screen === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => navigate(item.id)}
                  className={`w-full min-h-[42px] px-3 rounded-xl flex items-center gap-3 text-sm font-medium transition-colors ${
                    isActive
                      ? 'bg-gradient-to-r from-blue-600/20 to-violet-600/15 text-white border border-blue-500/35'
                      : 'text-slate-300 hover:text-white hover:bg-white/[0.04] border border-transparent'
                  }`}
                >
                  <Icon
                    className={`w-4 h-4 shrink-0 ${isActive ? 'text-blue-400' : 'text-slate-400'}`}
                  />
                  <span className="truncate">{item.label}</span>
                </button>
              );
            })}
          </div>

          <div className="space-y-1">
            <p className="px-3 pb-1 text-xs font-medium text-slate-500">
              {t.sectionUpcomingTools}
            </p>
            {previewNav.map((item) => {
              const Icon = item.icon;
              const isActive = screen === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => navigate(item.id)}
                  className={`w-full min-h-[42px] px-3 rounded-xl flex items-center justify-between gap-2 text-sm font-medium transition-colors ${
                    isActive
                      ? 'bg-violet-600/15 text-white border border-violet-500/35'
                      : 'text-slate-400 hover:text-slate-200 hover:bg-white/[0.04] border border-transparent'
                  }`}
                >
                  <span className="flex items-center gap-3 min-w-0">
                    <Icon className="w-4 h-4 shrink-0" />
                    <span className="truncate">{item.label}</span>
                  </span>
                  <span className="text-[11px] text-violet-300/75 shrink-0">
                    {t.statusPreview}
                  </span>
                </button>
              );
            })}
          </div>

          <div className="space-y-1 pt-2 border-t border-white/[0.06]">
            <p className="px-3 pb-1 text-xs font-medium text-slate-500">{t.sectionLegal}</p>
            <button
              type="button"
              onClick={() => navigate('privacy')}
              className={`w-full min-h-[40px] px-3 rounded-xl flex items-center gap-3 text-xs font-medium transition-colors ${
                screen === 'privacy'
                  ? 'bg-white/10 text-white'
                  : 'text-slate-400 hover:text-slate-200 hover:bg-white/[0.04]'
              }`}
            >
              <Shield className="w-4 h-4 shrink-0" />
              <span className="truncate">{t.navPrivacy}</span>
            </button>
            <button
              type="button"
              onClick={() => navigate('terms')}
              className={`w-full min-h-[40px] px-3 rounded-xl flex items-center gap-3 text-xs font-medium transition-colors ${
                screen === 'terms'
                  ? 'bg-white/10 text-white'
                  : 'text-slate-400 hover:text-slate-200 hover:bg-white/[0.04]'
              }`}
            >
              <FileText className="w-4 h-4 shrink-0" />
              <span className="truncate">{t.navTerms}</span>
            </button>
          </div>
        </nav>

        {/* Sidebar Language Selector */}
        <div className="p-3 border-t border-white/[0.08]">
          <label htmlFor="sidebar-lang" className="sr-only">
            {t.selectLanguage}
          </label>
          <div className="relative flex items-center">
            <Globe className="w-4 h-4 text-slate-400 absolute start-3 pointer-events-none" />
            <select
              id="sidebar-lang"
              value={language}
              onChange={(e) => setLanguage(e.target.value as LanguageCode)}
              className="w-full min-h-[40px] ps-9 pe-3 rounded-xl border border-white/10 bg-[#070B14] text-xs font-medium text-slate-200 focus:border-blue-500 focus:outline-none"
            >
              {SUPPORTED_LANGUAGES.map((l) => (
                <option key={l.code} value={l.code}>
                  {l.nativeName} · {l.name}
                </option>
              ))}
            </select>
          </div>
        </div>
      </aside>

      {/* Main Content Shell */}
      <div className="flex-1 flex flex-col min-w-0 lg:ps-64">
        {/* Top Header Bar (compact 52px mobile, 64px desktop) */}
        <header className="sticky top-0 z-20 h-[52px] lg:h-16 px-4 sm:px-6 lg:px-8 border-b border-white/[0.08] bg-[#070B14]/90 backdrop-blur-md flex items-center justify-between gap-4">
          <div className="flex items-center gap-2.5 min-w-0">
            <button
              type="button"
              onClick={() => navigate('home')}
              className="lg:hidden flex items-center gap-2.5 min-w-0"
            >
              <img
                src="/pwa-192x192.png"
                alt="SUPER AI APP"
                referrerPolicy="no-referrer"
                className="w-7 h-7 rounded-lg object-cover shrink-0"
              />
              <span className="font-display text-sm font-bold tracking-tight text-white whitespace-nowrap">
                {t.appName}
              </span>
            </button>
            <span className="hidden lg:inline font-display text-base font-semibold text-white truncate">
              {screenTitleMap[screen]}
            </span>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            {/* Compact Mobile Language Switcher */}
            <div className="lg:hidden relative flex items-center">
              <label htmlFor="mobile-lang" className="sr-only">
                {t.selectLanguage}
              </label>
              <select
                id="mobile-lang"
                value={language}
                onChange={(e) => setLanguage(e.target.value as LanguageCode)}
                className="min-h-[36px] px-2.5 rounded-lg border border-white/10 bg-[#0D1424] text-xs font-medium text-slate-200 focus:border-blue-500 focus:outline-none"
              >
                {SUPPORTED_LANGUAGES.map((l) => (
                  <option key={l.code} value={l.code}>
                    {l.nativeName}
                  </option>
                ))}
              </select>
            </div>

            <PWAInstallButton
              label={t.installApp}
              guideTitle={t.installGuideTitle}
              compact
            />
          </div>
        </header>

        {/* Active Screen Viewport */}
        <main className="flex-1 px-4 sm:px-6 lg:px-8 pt-6 pb-24 lg:pb-8 max-w-7xl w-full mx-auto">
          {screen === 'home' && (
            <HomeScreen
              t={t}
              language={language}
              onSelectLanguage={setLanguage}
              onNavigate={navigate}
            />
          )}
          {screen === 'chat' && (
            <ChatScreen
              t={t}
              language={language}
              prefillPrompt={chatPrefill}
              onConsumePrefill={() => setChatPrefill('')}
            />
          )}
          {screen === 'translate' && <TranslatorScreen t={t} language={language} />}
          {screen === 'writer' && <WriterScreen t={t} language={language} />}
          {screen === 'study' && <StudyScreen t={t} language={language} />}
          {screen === 'youtube' && <YouTubeSeoScreen t={t} language={language} />}
          {screen === 'summarize' && <SummarizerScreen t={t} language={language} />}
          {screen === 'image' && (
            <ImageStudioPreviewScreen t={t} onRefineInChat={handleRefinePromptInChat} />
          )}
          {screen === 'voice' && (
            <VoiceAssistantPreviewScreen
              t={t}
              language={language}
              onOpenChat={() => navigate('chat')}
            />
          )}
          {screen === 'privacy' && (
            <LegalScreen type="privacy" t={t} onBack={() => navigate('home')} />
          )}
          {screen === 'terms' && (
            <LegalScreen type="terms" t={t} onBack={() => navigate('home')} />
          )}
        </main>
      </div>

      {/* Mobile Fixed Bottom Navigation Bar (5 thumb-zone destinations, compact height <= 60px) */}
      <nav
        aria-label="Mobile Navigation"
        className="lg:hidden fixed bottom-0 inset-x-0 z-30 border-t border-white/[0.08] bg-[#0A0F1C]/95 backdrop-blur-md pb-safe"
      >
        <div className="grid grid-cols-5 h-[58px] items-center">
          {(
            [
              { id: 'home', label: t.navHome, icon: Home },
              { id: 'chat', label: t.navChat, icon: MessageSquare },
              { id: 'translate', label: t.navTranslate, icon: Languages },
              { id: 'study', label: t.navStudy, icon: BookOpen },
            ] as const
          ).map((tab) => {
            const Icon = tab.icon;
            const active = screen === tab.id && !mobileToolsOpen;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => navigate(tab.id)}
                className={`min-h-[48px] flex flex-col items-center justify-center gap-0.5 px-1 transition-colors ${
                  active ? 'text-blue-400' : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                <Icon className="w-5 h-5" />
                <span className="text-[10px] font-medium truncate max-w-full">
                  {tab.label}
                </span>
              </button>
            );
          })}

          <button
            type="button"
            onClick={() => setMobileToolsOpen(true)}
            className={`min-h-[48px] flex flex-col items-center justify-center gap-0.5 px-1 transition-colors ${
              mobileToolsOpen ||
              ['writer', 'youtube', 'summarize', 'image', 'voice', 'privacy', 'terms'].includes(
                screen
              )
                ? 'text-violet-400'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <LayoutGrid className="w-5 h-5" />
            <span className="text-[10px] font-medium truncate max-w-full">
              {t.navTools}
            </span>
          </button>
        </div>
      </nav>

      {/* Mobile All-Tools Bottom Sheet */}
      {mobileToolsOpen && (
        <div
          className="lg:hidden fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-end"
          role="dialog"
          aria-modal="true"
          onClick={() => setMobileToolsOpen(false)}
        >
          <div
            className="w-full rounded-t-3xl bg-[#0D1424] border-t border-white/10 p-5 pb-8 max-h-[82dvh] overflow-y-auto space-y-5"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="w-10 h-1.5 rounded-full bg-white/15 mx-auto" />
            <div className="flex items-center justify-between">
              <h2 className="font-display text-lg font-bold text-white">{t.navTools}</h2>
              <button
                type="button"
                onClick={() => setMobileToolsOpen(false)}
                aria-label="Close"
                className="min-h-[40px] min-w-[40px] rounded-xl flex items-center justify-center text-slate-400 hover:text-white hover:bg-white/5"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              {activeToolNav.slice(1).map((item) => {
                const Icon = item.icon;
                const active = screen === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => navigate(item.id)}
                    className={`min-h-[54px] px-3.5 py-3 rounded-xl border flex items-center gap-3 text-start text-sm font-medium ${
                      active
                        ? 'bg-blue-600/20 border-blue-500/50 text-white'
                        : 'bg-[#080D18] border-white/[0.07] text-slate-200'
                    }`}
                  >
                    <Icon className="w-4 h-4 text-blue-400 shrink-0" />
                    <span className="truncate">{item.label}</span>
                  </button>
                );
              })}
            </div>

            <div className="space-y-2 pt-2 border-t border-white/[0.07]">
              <p className="text-xs text-slate-400">{t.sectionUpcomingTools}</p>
              <div className="grid grid-cols-2 gap-2.5">
                {previewNav.map((item) => {
                  const Icon = item.icon;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => navigate(item.id)}
                      className="min-h-[50px] px-3.5 py-2.5 rounded-xl border border-white/[0.06] bg-[#080D18] flex items-center gap-2.5 text-start text-xs font-medium text-slate-300"
                    >
                      <Icon className="w-4 h-4 text-violet-400 shrink-0" />
                      <span className="truncate">{item.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="flex items-center justify-between gap-4 pt-3 border-t border-white/[0.07] text-xs text-slate-400">
              <button
                type="button"
                onClick={() => navigate('privacy')}
                className="min-h-[40px] px-2 hover:text-white"
              >
                {t.navPrivacy}
              </button>
              <button
                type="button"
                onClick={() => navigate('terms')}
                className="min-h-[40px] px-2 hover:text-white"
              >
                {t.navTerms}
              </button>
            </div>
          </div>
        </div>
      )}

      <OfflineIndicator message={t.offlineMessage} />
    </div>
  );
}
