import { ArrowRight, Trash2, Ticket } from 'lucide-react';
import { MAX_SEATS_PER_BOOKING } from '../../utils/constants';
import { formatCurrency } from '../../utils/formatters';
import { Button } from '../common/Button';

export function BookingSummaryPanel({
  event,
  selectedSeats = [],
  submittingHold = false,
  onRemoveSeat,
  onRequestClear,
  onProceedToCheckout,
}) {
  const totalAmount = selectedSeats.reduce((sum, s) => sum + Number(s.price || 0), 0);

  return (
    <div className="rounded-2xl border border-zinc-200 dark:border-white/10 bg-white dark:bg-zinc-900/90 p-5 shadow-lg shadow-black/5 dark:shadow-black/30 space-y-5">
      <div className="flex items-center justify-between border-b border-zinc-100 dark:border-white/8 pb-4">
        <div>
          <h2 className="font-display text-base font-bold text-zinc-950 dark:text-white">
            Your Seat Selection
          </h2>
          <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5 truncate max-w-[230px]">
            {event?.title}
          </p>
        </div>
        <span className="rounded-full bg-blue-500/15 px-2.5 py-1 font-mono text-xs font-semibold text-blue-500">
          {selectedSeats.length} / {MAX_SEATS_PER_BOOKING}
        </span>
      </div>

      {selectedSeats.length === 0 ? (
        <div className="rounded-xl border border-dashed border-zinc-200 dark:border-zinc-800 py-8 px-4 text-center">
          <Ticket className="mx-auto h-6 w-6 text-zinc-400" />
          <p className="mt-2 text-sm font-medium text-zinc-700 dark:text-zinc-300">
            No seats selected yet
          </p>
          <p className="mt-1 text-xs text-zinc-500 dark:text-zinc-400">
            Click any green seat on the arena map to reserve up to {MAX_SEATS_PER_BOOKING} tickets.
          </p>
        </div>
      ) : (
        <div className="space-y-2.5 max-h-64 overflow-y-auto pr-1">
          {selectedSeats.map((seat) => (
            <div
              key={seat.id}
              className="flex items-center justify-between gap-3 rounded-xl border border-zinc-200/80 dark:border-white/8 bg-zinc-50 dark:bg-zinc-950/70 px-3.5 py-2.5"
            >
              <div className="min-w-0">
                <p className="text-xs font-semibold text-zinc-950 dark:text-white truncate">
                  {seat.sectionName || seat.section}
                </p>
                <p className="font-mono text-[11px] text-zinc-500 dark:text-zinc-400">
                  Row {seat.row} • Seat #{seat.seatNumber}
                </p>
              </div>
              <div className="flex items-center gap-2.5 shrink-0">
                <span className="font-mono text-xs font-bold text-zinc-900 dark:text-zinc-100">
                  {formatCurrency(seat.price)}
                </span>
                <button
                  type="button"
                  onClick={() => onRemoveSeat?.(seat)}
                  className="rounded-lg p-1 text-zinc-400 hover:bg-red-500/10 hover:text-red-500 transition-colors cursor-pointer"
                  aria-label={`Remove Row ${seat.row} Seat ${seat.seatNumber}`}
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      <div className="border-t border-zinc-100 dark:border-white/8 pt-4 space-y-4">
        <div className="flex items-baseline justify-between">
          <span className="text-sm text-zinc-600 dark:text-zinc-400">Total Amount</span>
          <span className="font-mono text-2xl font-bold text-zinc-950 dark:text-white">
            {formatCurrency(totalAmount)}
          </span>
        </div>

        <div className="flex flex-col gap-2.5">
          <Button
            variant="primary"
            size="lg"
            disabled={selectedSeats.length === 0}
            loading={submittingHold}
            onClick={onProceedToCheckout}
            className="w-full"
          >
            Proceed to Checkout
            <ArrowRight className="h-4 w-4" />
          </Button>

          {selectedSeats.length > 0 && (
            <Button
              variant="ghost"
              size="sm"
              disabled={submittingHold}
              onClick={onRequestClear}
              className="w-full text-zinc-500 hover:text-red-500"
            >
              Clear Selection
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}
