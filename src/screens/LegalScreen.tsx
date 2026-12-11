import React from 'react';
import { ArrowLeft } from 'lucide-react';
import type { TranslationStrings } from '../i18n/translations';

interface LegalScreenProps {
  type: 'privacy' | 'terms';
  t: TranslationStrings;
  onBack: () => void;
}

export const LegalScreen: React.FC<LegalScreenProps> = ({ type, t, onBack }) => {
  const isPrivacy = type === 'privacy';

  return (
    <div className="max-w-3xl mx-auto space-y-6 pb-10">
      <button
        type="button"
        onClick={onBack}
        className="inline-flex items-center gap-2 min-h-[40px] text-sm font-medium text-slate-400 hover:text-white transition-colors"
      >
        <ArrowLeft className="w-4 h-4 rtl:rotate-180" />
        <span>{t.navHome}</span>
      </button>

      <div className="space-y-2 border-b border-white/[0.08] pb-5">
        <h1 className="font-display text-2xl sm:text-3xl font-bold text-white">
          {isPrivacy ? t.navPrivacy : t.navTerms}
        </h1>
        <p className="text-xs sm:text-sm text-slate-400">
          SUPER AI APP · Effective December 2026
        </p>
      </div>

      {isPrivacy ? (
        <article className="space-y-6 text-sm sm:text-[15px] text-slate-300 leading-relaxed">
          <section className="space-y-2">
            <h2 className="font-display text-lg font-semibold text-white">
              1. Information We Process
            </h2>
            <p>
              When you submit prompts, translations, study questions, or text for summarization in SUPER AI APP, your input is sent securely over HTTPS to our backend server, which forwards the request to the Gemini API solely to generate your requested response.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="font-display text-lg font-semibold text-white">
              2. Local Device Storage
            </h2>
            <p>
              SUPER AI APP stores your preferred interface language and recent AI Chat conversation history locally in your browser’s storage (`localStorage`) so your preferences persist across sessions. You can clear your conversation history at any time using the Clear / New Chat button.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="font-display text-lg font-semibold text-white">
              3. API Key & Server Security
            </h2>
            <p>
              All AI model credentials remain strictly on the server and are never exposed to client-side browser code. We do not ask you to paste secret keys into the interface, and we do not sell or rent user inputs to third-party advertisers.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="font-display text-lg font-semibold text-white">
              4. Sensitive Data Guidance
            </h2>
            <p>
              Please avoid entering passwords, payment card numbers, government IDs, or confidential medical records into any AI prompt field.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="font-display text-lg font-semibold text-white">
              5. Offline & PWA Caching
            </h2>
            <p>
              When installed as a Progressive Web App (PWA), static interface files (HTML, CSS, scripts, and icons) are cached on your device for fast startup. Live AI requests always require an active internet connection.
            </p>
          </section>
        </article>
      ) : (
        <article className="space-y-6 text-sm sm:text-[15px] text-slate-300 leading-relaxed">
          <section className="space-y-2">
            <h2 className="font-display text-lg font-semibold text-white">
              1. Acceptance of Terms
            </h2>
            <p>
              By accessing or installing SUPER AI APP, you agree to use the application responsibly and in compliance with all applicable local and international laws.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="font-display text-lg font-semibold text-white">
              2. AI-Generated Output Accuracy
            </h2>
            <p>
              AI responses, translations, study explanations, SEO suggestions, and summaries are generated automatically and may occasionally contain inaccuracies or omissions. Always verify critical medical, legal, financial, or academic information independently before relying on it.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="font-display text-lg font-semibold text-white">
              3. Free-Tier Availability & Rate Limits
            </h2>
            <p>
              SUPER AI APP operates on free-tier compatible AI endpoints. During periods of high usage, rate limits or temporary quotas may apply. When a limit is reached, the app will display a clear notice rather than fabricated responses.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="font-display text-lg font-semibold text-white">
              4. Preview Features
            </h2>
            <p>
              Features marked as “Coming Soon” (such as Image Studio and Voice Assistant) are preview interfaces only and do not provide live generation until explicitly activated.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="font-display text-lg font-semibold text-white">
              5. Acceptable Use
            </h2>
            <p>
              You agree not to use SUPER AI APP to generate harmful, deceptive, unlawful, or abusive content, nor to attempt automated scraping or denial-of-service traffic against the API endpoints.
            </p>
          </section>
        </article>
      )}
    </div>
  );
};
