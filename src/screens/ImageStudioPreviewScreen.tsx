import React, { useState } from 'react';
import { ArrowRight, Image as ImageIcon, Info } from 'lucide-react';
import type { TranslationStrings } from '../i18n/translations';

interface ImageStudioPreviewScreenProps {
  t: TranslationStrings;
  onRefineInChat: (prompt: string) => void;
}

const ASPECT_RATIOS = ['1:1', '16:9', '9:16', '4:3', '3:4'];
const STYLES = ['Photorealistic', 'Minimalist Editorial', '3D Render', 'Illustration', 'Architecture'];

export const ImageStudioPreviewScreen: React.FC<ImageStudioPreviewScreenProps> = ({
  t,
  onRefineInChat,
}) => {
  const [prompt, setPrompt] = useState('');
  const [aspectRatio, setAspectRatio] = useState('16:9');
  const [style, setStyle] = useState(STYLES[0]);

  const handleRefine = () => {
    const draft = prompt.trim() || 'a modern minimalist workspace overlooking a mountain valley at dusk';
    onRefineInChat(
      `Improve and expand this AI image prompt for high visual detail (Style: ${style}, Aspect Ratio: ${aspectRatio}):\n\n"${draft}"`
    );
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6 pb-8">
      <div className="space-y-1">
        <div className="flex flex-wrap items-center gap-3">
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-white">
            {t.navImage}
          </h1>
          <span className="text-xs font-medium text-violet-300">
            {t.statusPreview}
          </span>
        </div>
        <p className="text-sm text-slate-400">{t.descImage}</p>
      </div>

      {/* Honest Integration Status Notice */}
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

      {/* Prompt Builder Preview */}
      <div className="rounded-2xl border border-white/[0.08] bg-[#0D1424] p-5 sm:p-6 space-y-5">
        <div>
          <label htmlFor="img-prompt" className="block text-xs font-medium text-slate-400 mb-1.5">
            Draft Image Prompt
          </label>
          <textarea
            id="img-prompt"
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            rows={4}
            placeholder="Describe the scene, lighting, subject, and framing you plan to generate…"
            className="w-full rounded-xl border border-white/10 bg-[#080D18] p-3.5 text-sm text-white placeholder:text-slate-500 focus:border-violet-500 focus:outline-none resize-none"
          />
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <p className="text-xs font-medium text-slate-400 mb-2">Aspect Ratio</p>
            <div className="flex flex-wrap gap-1.5">
              {ASPECT_RATIOS.map((ratio) => (
                <button
                  key={ratio}
                  type="button"
                  onClick={() => setAspectRatio(ratio)}
                  className={`min-h-[38px] px-3 rounded-lg text-xs font-mono transition-colors ${
                    aspectRatio === ratio
                      ? 'bg-violet-600 text-white'
                      : 'bg-white/[0.04] text-slate-300 hover:bg-white/[0.08]'
                  }`}
                >
                  {ratio}
                </button>
              ))}
            </div>
          </div>

          <div>
            <p className="text-xs font-medium text-slate-400 mb-2">Visual Style</p>
            <div className="flex flex-wrap gap-1.5">
              {STYLES.map((item) => (
                <button
                  key={item}
                  type="button"
                  onClick={() => setStyle(item)}
                  className={`min-h-[38px] px-3 rounded-lg text-xs font-medium transition-colors ${
                    style === item
                      ? 'bg-violet-600 text-white'
                      : 'bg-white/[0.04] text-slate-300 hover:bg-white/[0.08]'
                  }`}
                >
                  {item}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="pt-4 border-t border-white/[0.06] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <button
            type="button"
            disabled
            className="min-h-[44px] px-5 rounded-xl bg-white/[0.06] text-slate-400 text-sm font-medium inline-flex items-center justify-center gap-2 cursor-not-allowed"
          >
            <ImageIcon className="w-4 h-4" />
            <span>{t.statusPreview}</span>
          </button>

          <button
            type="button"
            onClick={handleRefine}
            className="min-h-[44px] px-5 rounded-xl bg-gradient-to-r from-blue-600 to-violet-600 hover:from-blue-500 hover:to-violet-500 text-sm font-semibold text-white inline-flex items-center justify-center gap-2 transition-all"
          >
            <span>{t.sendToChatBtn}</span>
            <ArrowRight className="w-4 h-4 rtl:rotate-180" />
          </button>
        </div>
      </div>
    </div>
  );
};
