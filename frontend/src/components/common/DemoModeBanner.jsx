import { FlaskConical, RefreshCw } from 'lucide-react';

export function DemoModeBanner({ isDemoMode, reason, onTryLive }) {
  if (!isDemoMode) return null;

  return (
    <div className="no-print border-b border-amber-500/25 bg-amber-500/10 text-amber-900 dark:text-amber-200">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-2 px-4 py-2 text-xs sm:px-6 lg:px-8">
        <div className="flex items-center gap-2">
          <FlaskConical className="h-3.5 w-3.5 shrink-0 text-amber-600 dark:text-amber-400" />
          <span>
            <strong className="font-semibold">Demo Mode Active:</strong>{' '}
            {reason ||
              'Backend API is currently unavailable. Simulated concert data, 50,000-seat arena map, holds, and test checkout are active.'}
          </span>
        </div>
        {onTryLive && (
          <button
            type="button"
            onClick={onTryLive}
            className="inline-flex items-center gap-1 rounded-md border border-amber-500/40 bg-amber-500/15 px-2 py-0.5 font-medium hover:bg-amber-500/25 transition-colors cursor-pointer"
          >
            <RefreshCw className="h-3 w-3" />
            Reconnect Live API
          </button>
        )}
      </div>
    </div>
  );
}
