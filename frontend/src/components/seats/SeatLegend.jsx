import { SEAT_LEGEND } from '../../utils/constants';

export function SeatLegend({ counts }) {
  return (
    <div
      className="flex flex-wrap items-center gap-3 sm:gap-5 rounded-2xl border border-zinc-200 dark:border-white/10 bg-white dark:bg-zinc-900/80 px-4 py-3"
      aria-label="Seat availability legend"
    >
      {SEAT_LEGEND.map((item) => {
        const count =
          item.status === 'available'
            ? counts?.available
            : item.status === 'sold'
            ? counts?.sold
            : item.status === 'held'
            ? counts?.held
            : counts?.selected;

        return (
          <div key={item.status} className="flex items-center gap-2 text-xs">
            <span
              className={`inline-flex h-3.5 w-3.5 items-center justify-center rounded-sm ring-2 ${item.bgClass} ${item.ringClass}`}
              aria-hidden="true"
            >
              {item.status === 'selected' && (
                <span className="h-1.5 w-1.5 rounded-full bg-white" />
              )}
              {item.status === 'sold' && (
                <span className="h-0.5 w-2 bg-white/90 rotate-45 block" />
              )}
            </span>
            <span className="font-medium text-zinc-900 dark:text-zinc-100">{item.label}</span>
            {typeof count === 'number' && (
              <span className="font-mono text-[11px] text-zinc-500 dark:text-zinc-400">
                ({count.toLocaleString()})
              </span>
            )}
          </div>
        );
      })}
    </div>
  );
}
