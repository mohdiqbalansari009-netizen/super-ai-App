import React from 'react';
import { ArrowRight, Info, MicOff } from 'lucide-react';
import {
  getLanguageMeta,
  type LanguageCode,
  type TranslationStrings,
} from '../i18n/translations';

interface VoiceAssistantPreviewScreenProps {
  t: TranslationStrings;
  language: LanguageCode;
  onOpenChat: () => void;
}

export const VoiceAssistantPreviewScreen: React.FC<VoiceAssistantPreviewScreenProps> = ({
  t,
  language,
  onOpenChat,
}) => {
  const langMeta = getLanguageMeta(language);

  return (
    <div className="max-w-4xl mx-auto space-y-6 pb-8">
      <div className="space-y-1">
        <div className="flex flex-wrap items-center gap-3">
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-white">
            {t.navVoice}
          </h1>
          <span className="text-xs font-medium text-violet-300">
            {t.statusPreview}
          </span>
        </div>
        <p className="text-sm text-slate-400">{t.descVoice}</p>
      </div>

      <div className="rounded-2xl border border-violet-500/30 bg-violet-950/25 p-5 flex items-start gap-3.5">
        <Info className="w-5 h-5 text-violet-300 shrink-0 mt-0.5" />
        <div className="space-y-1.5">
          <h2 className="font-display text-sm sm:text-base font-semibold text-white">
            {t.comingSoonNotice}
          </h2>
          <p className="text-sm text-slate-300 leading-relaxed">
            {t.comingSoonDetail}
          </p>
        </div>
      </div>

      {/* Voice Preview Console */}
      <div className="rounded-2xl border border-white/[0.08] bg-[#0D1424] p-8 sm:p-12 flex flex-col items-center text-center space-y-6">
        <div className="w-24 h-24 rounded-full border border-white/10 bg-[#080D18] flex items-center justify-center text-slate-400">
          <MicOff className="w-9 h-9" />
        </div>

        <div className="space-y-2 max-w-md">
          <h2 className="font-display text-xl font-semibold text-white">
            {t.navVoice} · {langMeta.nativeName}
          </h2>
          <p className="text-sm text-slate-400 leading-relaxed">
            Hands-free multilingual speech input and real-time voice replies are planned for an upcoming release. Until connected, microphone capture is disabled so no audio is recorded or simulated.
          </p>
        </div>

        <button
          type="button"
          onClick={onOpenChat}
          className="min-h-[46px] px-6 rounded-xl bg-gradient-to-r from-blue-600 to-violet-600 hover:from-blue-500 hover:to-violet-500 text-sm font-semibold text-white inline-flex items-center justify-center gap-2 transition-all"
        >
          <span>{t.openChatInstead}</span>
          <ArrowRight className="w-4 h-4 rtl:rotate-180" />
        </button>
      </div>
    </div>
  );
};
