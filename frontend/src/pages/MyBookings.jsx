import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { ArrowUpRight, Calendar, MapPin, Ticket } from 'lucide-react';
import { bookingApi } from '../api/bookingApi';
import { useAuth } from '../context/AuthContext';
import { formatCurrency, formatEventDate, formatEventTime } from '../utils/formatters';
import { Badge } from '../components/common/Badge';
import { Button } from '../components/common/Button';
import { Skeleton } from '../components/common/Skeleton';
import { EmptyState } from '../components/common/EmptyState';
import { ErrorState } from '../components/common/ErrorState';

export function MyBookings() {
  const { user } = useAuth();
  const [tab, setTab] = useState('upcoming');

  const { data, isLoading, isError, error, refetch } = useQuery({
    queryKey: ['my-bookings', user?.id],
    queryFn: () => bookingApi.getMyBookings(user?.id),
  });

  const bookings = data?.bookings || [];

  const { upcoming, previous } = useMemo(() => {
    const now = Date.now();
    const up = [];
    const prev = [];
    bookings.forEach((b) => {
      const ts = new Date(b.eventDate || b.createdAt).getTime();
      if (!Number.isNaN(ts) && ts < now) {
        prev.push(b);
      } else {
        up.push(b);
      }
    });
    return { upcoming: up, previous: prev };
  }, [bookings]);

  const visibleList = tab === 'upcoming' ? upcoming : previous;

  return (
    <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6 lg:px-8 pb-20 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-widest text-rose-500">
            Ticket Wallet
          </p>
          <h1 className="mt-1 font-display text-3xl font-bold tracking-tight text-zinc-950 dark:text-white">
            My Bookings
          </h1>
        </div>

        <div className="inline-flex rounded-xl border border-zinc-200 dark:border-white/10 bg-white dark:bg-zinc-900 p-1">
          <button
            type="button"
            onClick={() => setTab('upcoming')}
            className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
              tab === 'upcoming'
                ? 'bg-rose-600 text-white'
                : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-950 dark:hover:text-white'
            }`}
          >
            Upcoming ({upcoming.length})
          </button>
          <button
            type="button"
            onClick={() => setTab('previous')}
            className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
              tab === 'previous'
                ? 'bg-rose-600 text-white'
                : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-950 dark:hover:text-white'
            }`}
          >
            Previous ({previous.length})
          </button>
        </div>
      </div>

      {isLoading ? (
        <div className="space-y-4">
          <Skeleton className="h-36 w-full" />
          <Skeleton className="h-36 w-full" />
        </div>
      ) : isError ? (
        <ErrorState
          title="Could not load bookings"
          message={error?.message}
          onRetry={() => refetch()}
        />
      ) : visibleList.length === 0 ? (
        <EmptyState
          icon={Ticket}
          title={tab === 'upcoming' ? 'No upcoming concert bookings' : 'No previous concert bookings'}
          description="When you reserve seats and complete checkout, your digital passes appear here."
          action={
            <Link to="/">
              <Button variant="primary">Explore Concerts</Button>
            </Link>
          }
        />
      ) : (
        <div className="space-y-4">
          {visibleList.map((booking) => (
            <div
              key={booking.id || booking.bookingReference}
              className="rounded-2xl border border-zinc-200 dark:border-white/10 bg-white dark:bg-zinc-900/75 p-5 sm:p-6 flex flex-col md:flex-row md:items-center justify-between gap-6"
            >
              <div className="space-y-3">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-mono text-xs font-bold text-rose-500">
                    {booking.bookingReference || booking.id}
                  </span>
                  <Badge tone={booking.paymentStatus === 'paid' ? 'success' : 'warning'}>
                    {booking.paymentStatus || 'Paid'}
                  </Badge>
                  {booking.isDemo && <Badge tone="warning">Demo</Badge>}
                </div>

                <h2 className="font-display text-lg font-bold text-zinc-950 dark:text-white">
                  {booking.eventTitle}
                </h2>

                <div className="flex flex-wrap gap-x-5 gap-y-1.5 text-xs text-zinc-600 dark:text-zinc-400">
                  <span className="inline-flex items-center gap-1.5">
                    <Calendar className="h-3.5 w-3.5 text-zinc-400" />
                    {formatEventDate(booking.eventDate)} • {formatEventTime(booking.eventDate)}
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <MapPin className="h-3.5 w-3.5 text-zinc-400" />
                    {booking.venue}
                    {booking.city ? `, ${booking.city}` : ''}
                  </span>
                </div>

                <div className="flex flex-wrap gap-1.5 pt-1">
                  {(booking.seats || []).map((seat) => (
                    <span
                      key={seat.id}
                      className="rounded-lg border border-zinc-200 dark:border-white/10 bg-zinc-50 dark:bg-zinc-950 px-2.5 py-1 font-mono text-[11px] text-zinc-700 dark:text-zinc-300"
                    >
                      {seat.section} • Row {seat.row} • #{seat.seatNumber}
                    </span>
                  ))}
                </div>
              </div>

              <div className="flex sm:flex-row md:flex-col items-center md:items-end justify-between gap-3 border-t md:border-t-0 pt-4 md:pt-0 border-zinc-100 dark:border-white/8 shrink-0">
                <div className="md:text-right">
                  <span className="block text-[11px] uppercase tracking-wider text-zinc-500">
                    Amount Paid
                  </span>
                  <span className="font-mono text-xl font-bold text-zinc-950 dark:text-white">
                    {formatCurrency(booking.totalAmount)}
                  </span>
                </div>

                <Link
                  to={`/booking/success/${booking.id || booking.bookingReference}`}
                  state={{ booking }}
                >
                  <Button variant="outline" size="sm">
                    View Pass
                    <ArrowUpRight className="h-3.5 w-3.5" />
                  </Button>
                </Link>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
