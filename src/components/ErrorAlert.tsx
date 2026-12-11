import React from 'react';
import { AlertTriangle, Clock, RefreshCw } from 'lucide-react';
import type { ApiErrorInfo } from '../services/aiClient';

interface ErrorAlertProps {
  error: ApiErrorInfo;
  rateLimitTitle: string;
  errorTitle: string;
  retryLabel: string;
  onRetry?: () => void;
}

export const ErrorAlert: React.FC<ErrorAlertProps> = ({
  error,
  rateLimitTitle,
  errorTitle,
  retryLabel,
  onRetry,
}) => {
  const isRateLimit = error.code === 'RATE_LIMIT';
  const isTransientWarning = isRateLimit || error.code === 'SERVICE_OVERLOADED';
  const heading = isRateLimit
    ? rateLimitTitle
    : error.code === 'SERVICE_OVERLOADED'
      ? 'High Demand — Temporary 503'
      : errorTitle;

  return (
    <div
      role="alert"
      className={`rounded-2xl border p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 ${
        isTransientWarning
          ? 'bg-amber-950/40 border-amber-500/35 text-amber-100'
          : 'bg-rose-950/40 border-rose-500/35 text-rose-100'
      }`}
    >
      <div className="flex items-start gap-3">
        {isTransientWarning ? (
          <Clock className="w-5 h-5 text-amber-400 shrink-0 mt-0.5" />
        ) : (
          <AlertTriangle className="w-5 h-5 text-rose-400 shrink-0 mt-0.5" />
        )}
        <div className="space-y-1">
          <p className="text-sm font-semibold text-white">{heading}</p>
          <p className="text-sm opacity-90 leading-relaxed">{error.message}</p>
        </div>
      </div>

      {onRetry && (
        <button
          type="button"
          onClick={onRetry}
          className="inline-flex items-center justify-center gap-2 px-4 py-2 min-h-[40px] rounded-xl bg-white/10 hover:bg-white/15 text-sm font-medium text-white transition-colors whitespace-nowrap shrink-0"
        >
          <RefreshCw className="w-4 h-4" />
          <span>{retryLabel}</span>
        </button>
      )}
    </div>
  );
};
