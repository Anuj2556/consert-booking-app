import { Clock, AlertTriangle } from 'lucide-react';
import { formatCountdown } from '../../utils/formatters';

export function HoldCountdown({ remainingMs, isExpired }) {
  const isUrgent = !isExpired && remainingMs > 0 && remainingMs <= 60_000;

  return (
    <div
      className={`flex items-center justify-between gap-4 rounded-2xl border px-4 py-3.5 ${
        isExpired
          ? 'border-red-500/40 bg-red-500/10 text-red-700 dark:text-red-300'
          : isUrgent
          ? 'border-amber-500/40 bg-amber-500/10 text-amber-800 dark:text-amber-200'
          : 'border-emerald-500/30 bg-emerald-500/10 text-emerald-800 dark:text-emerald-200'
      }`}
    >
      <div className="flex items-center gap-2.5 text-sm font-medium">
        {isExpired ? (
          <AlertTriangle className="h-4 w-4 shrink-0" />
        ) : (
          <Clock className="h-4 w-4 shrink-0" />
        )}
        <span>
          {isExpired
            ? 'Seat hold window has expired'
            : 'Seats locked for you — complete checkout within'}
        </span>
      </div>

      <span className="font-mono text-lg font-bold tracking-tight tabular-nums">
        {formatCountdown(remainingMs)}
      </span>
    </div>
  );
}
