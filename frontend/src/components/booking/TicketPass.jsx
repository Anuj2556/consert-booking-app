import { Calendar, CheckCircle2, MapPin, QrCode, Ticket } from 'lucide-react';
import { formatCurrency, formatEventDate, formatEventTime } from '../../utils/formatters';
import { Badge } from '../common/Badge';

export function TicketPass({ booking }) {
  if (!booking) return null;
  const seats = booking.seats || [];

  return (
    <div className="print-ticket-sheet overflow-hidden rounded-3xl border border-zinc-200 dark:border-white/15 bg-white dark:bg-zinc-900 shadow-2xl shadow-black/10 dark:shadow-black/50">
      {/* Top Header Strip */}
      <div className="bg-zinc-950 text-white px-6 py-5 sm:px-8 flex flex-wrap items-center justify-between gap-4 border-b border-white/10">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-rose-600 text-white">
            <Ticket className="h-5 w-5" />
          </div>
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-widest text-rose-400">
              Venuora Official Digital Pass
            </p>
            <h2 className="font-display text-lg font-bold">{booking.eventTitle}</h2>
          </div>
        </div>

        <div className="text-right">
          <span className="block text-[11px] uppercase tracking-wider text-zinc-400">
            Booking Reference
          </span>
          <span className="font-mono text-base font-bold text-white">
            {booking.bookingReference || booking.id}
          </span>
        </div>
      </div>

      {/* Main Pass Body */}
      <div className="grid grid-cols-1 md:grid-cols-12">
        <div className="md:col-span-8 p-6 sm:p-8 space-y-6">
          <div className="flex flex-wrap items-center gap-2.5">
            <Badge tone="success">
              <CheckCircle2 className="h-3 w-3" />
              {booking.status || 'Confirmed'}
            </Badge>
            <Badge tone="neutral" className="capitalize">
              Payment: {booking.paymentStatus || 'Paid'}
            </Badge>
            {booking.isDemo && <Badge tone="warning">Simulated Demo Pass</Badge>}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
            <div className="flex items-start gap-2.5">
              <Calendar className="h-4 w-4 text-rose-500 mt-0.5 shrink-0" />
              <div>
                <p className="text-xs text-zinc-500 dark:text-zinc-400">Date &amp; Time</p>
                <p className="font-semibold text-zinc-950 dark:text-white">
                  {formatEventDate(booking.eventDate)}
                </p>
                <p className="text-xs text-zinc-500 dark:text-zinc-400">
                  {formatEventTime(booking.eventDate)}
                </p>
              </div>
            </div>

            <div className="flex items-start gap-2.5">
              <MapPin className="h-4 w-4 text-rose-500 mt-0.5 shrink-0" />
              <div>
                <p className="text-xs text-zinc-500 dark:text-zinc-400">Venue</p>
                <p className="font-semibold text-zinc-950 dark:text-white">{booking.venue}</p>
                {booking.city && (
                  <p className="text-xs text-zinc-500 dark:text-zinc-400">{booking.city}</p>
                )}
              </div>
            </div>
          </div>

          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400 mb-2.5">
              Admit {seats.length} {seats.length === 1 ? 'Guest' : 'Guests'} — Assigned Seats
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {seats.map((seat) => (
                <div
                  key={seat.id}
                  className="rounded-xl border border-zinc-200 dark:border-white/10 bg-zinc-50 dark:bg-zinc-950/70 px-3.5 py-2.5 flex items-center justify-between"
                >
                  <div>
                    <p className="text-xs font-semibold text-zinc-950 dark:text-white">
                      {seat.sectionName || seat.section}
                    </p>
                    <p className="font-mono text-xs text-zinc-500 dark:text-zinc-400">
                      Row {seat.row} • Seat #{seat.seatNumber}
                    </p>
                  </div>
                  <span className="font-mono text-xs font-bold text-zinc-900 dark:text-zinc-100">
                    {formatCurrency(seat.price)}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Perforated Stub / QR Verification */}
        <div className="md:col-span-4 border-t md:border-t-0 md:border-l border-dashed border-zinc-300 dark:border-white/15 bg-zinc-50/70 dark:bg-zinc-950/50 p-6 sm:p-8 flex flex-col items-center justify-between text-center gap-5">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
              Gate Entry Code
            </p>
            <div className="mt-3 flex h-32 w-32 items-center justify-center rounded-2xl border border-zinc-200 dark:border-white/10 bg-white dark:bg-zinc-900 p-3">
              <QrCode className="h-24 w-24 text-zinc-900 dark:text-white" strokeWidth={1.5} />
            </div>
            <p className="mt-2 font-mono text-xs text-zinc-500 dark:text-zinc-400">
              {booking.bookingReference || booking.id}
            </p>
          </div>

          <div className="w-full border-t border-zinc-200 dark:border-white/10 pt-4">
            <span className="block text-xs text-zinc-500 dark:text-zinc-400">Total Paid</span>
            <span className="font-mono text-2xl font-bold text-zinc-950 dark:text-white">
              {formatCurrency(booking.totalAmount)}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
