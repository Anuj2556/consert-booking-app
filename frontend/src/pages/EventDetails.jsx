import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import {
  ArrowLeft,
  Calendar,
  Clock,
  MapPin,
  ShieldCheck,
  Ticket,
  Users,
} from 'lucide-react';
import { eventApi } from '../api/eventApi';
import { formatCurrency, formatEventDate, formatEventTime } from '../utils/formatters';
import { Button } from '../components/common/Button';
import { Badge } from '../components/common/Badge';
import { Skeleton } from '../components/common/Skeleton';
import { ErrorState } from '../components/common/ErrorState';

export function EventDetails() {
  const { eventId } = useParams();
  const [imgError, setImgError] = useState(false);

  const { data, isLoading, isError, error, refetch } = useQuery({
    queryKey: ['event', eventId],
    queryFn: () => eventApi.getEventById(eventId),
    enabled: Boolean(eventId),
  });

  if (isLoading) {
    return (
      <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8 space-y-6">
        <Skeleton className="h-80 w-full rounded-3xl" />
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
          <Skeleton className="h-64 lg:col-span-2" />
          <Skeleton className="h-64" />
        </div>
      </div>
    );
  }

  if (isError || !data?.event) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16">
        <ErrorState
          title="Event unavailable"
          message={error?.message || 'We could not load this concert event.'}
          onRetry={() => refetch()}
          secondaryAction={
            <Link to="/">
              <Button variant="primary">Back to Concerts</Button>
            </Link>
          }
        />
      </div>
    );
  }

  const event = data.event;
  const sections = event.sections || [];

  return (
    <div className="pb-20">
      {/* Banner */}
      <div className="relative overflow-hidden border-b border-zinc-200 dark:border-white/10 bg-zinc-950 text-white">
        {!imgError && event.posterUrl && (
          <img
            src={event.posterUrl}
            alt={event.title}
            onError={() => setImgError(true)}
            className="absolute inset-0 h-full w-full object-cover opacity-35"
          />
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-zinc-950 via-zinc-950/75 to-zinc-950/40" />

        <div className="relative mx-auto max-w-6xl px-4 py-10 sm:px-6 sm:py-16 lg:px-8">
          <Link
            to="/"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-zinc-300 hover:text-white mb-6"
          >
            <ArrowLeft className="h-4 w-4" />
            All Concerts
          </Link>

          <div className="flex flex-wrap items-center gap-2.5 mb-3">
            {event.badge && (
              <Badge tone="accent" className="bg-rose-500/20 text-rose-200 border-rose-500/40">
                {event.badge}
              </Badge>
            )}
            <Badge tone="neutral" className="bg-white/10 text-zinc-200 border-white/15 capitalize">
              {event.category || 'Live Concert'}
            </Badge>
          </div>

          <h1 className="font-display text-3xl sm:text-5xl font-extrabold tracking-tight text-white">
            {event.title}
          </h1>
          <p className="mt-2 text-lg font-medium text-rose-400">{event.artist}</p>

          <div className="mt-6 flex flex-wrap gap-x-8 gap-y-3 text-sm text-zinc-200">
            <span className="inline-flex items-center gap-2">
              <Calendar className="h-4 w-4 text-rose-400" />
              {formatEventDate(event.date)}
            </span>
            <span className="inline-flex items-center gap-2">
              <Clock className="h-4 w-4 text-rose-400" />
              {formatEventTime(event.date)} {event.doorsOpen ? `• Doors ${event.doorsOpen}` : ''}
            </span>
            <span className="inline-flex items-center gap-2">
              <MapPin className="h-4 w-4 text-rose-400" />
              {event.venue}
              {event.city ? `, ${event.city}` : ''}
            </span>
          </div>
        </div>
      </div>

      {/* Content */}
      <div className="mx-auto max-w-6xl px-4 pt-10 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
          <div className="lg:col-span-7 space-y-8">
            <section className="rounded-2xl border border-zinc-200 dark:border-white/10 bg-white dark:bg-zinc-900/70 p-6">
              <h2 className="font-display text-lg font-bold text-zinc-950 dark:text-white">
                About This Show
              </h2>
              <p className="mt-3 text-sm sm:text-base leading-relaxed text-zinc-600 dark:text-zinc-300">
                {event.description}
              </p>

              <div className="mt-6 grid grid-cols-2 sm:grid-cols-3 gap-4 border-t border-zinc-100 dark:border-white/8 pt-5 text-sm">
                <div>
                  <span className="text-xs text-zinc-500 dark:text-zinc-400">Venue</span>
                  <p className="font-medium text-zinc-900 dark:text-zinc-100 mt-0.5">
                    {event.venue}
                  </p>
                </div>
                <div>
                  <span className="text-xs text-zinc-500 dark:text-zinc-400">City</span>
                  <p className="font-medium text-zinc-900 dark:text-zinc-100 mt-0.5">
                    {event.city || 'Main Arena'}
                  </p>
                </div>
                <div>
                  <span className="text-xs text-zinc-500 dark:text-zinc-400">Total Capacity</span>
                  <p className="font-medium text-zinc-900 dark:text-zinc-100 mt-0.5">
                    {Number(event.totalSeats || event.totalCapacity || 0).toLocaleString()} seats
                  </p>
                </div>
              </div>
            </section>

            {/* Ticket Pricing Tiers */}
            <section className="rounded-2xl border border-zinc-200 dark:border-white/10 bg-white dark:bg-zinc-900/70 p-6">
              <div className="flex items-center justify-between mb-4">
                <h2 className="font-display text-lg font-bold text-zinc-950 dark:text-white">
                  Seating Sections &amp; Pricing
                </h2>
                <span className="text-xs text-zinc-500 dark:text-zinc-400">Max 6 seats / order</span>
              </div>

              <div className="space-y-3">
                {sections.map((sec) => {
                  const total = sec.totalSeats || sec.rows * sec.seatsPerRow;
                  const avail = sec.availableSeats ?? total;
                  return (
                    <div
                      key={sec.id}
                      className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-zinc-200/80 dark:border-white/8 bg-zinc-50 dark:bg-zinc-950/60 px-4 py-3.5"
                    >
                      <div>
                        <p className="font-semibold text-sm text-zinc-950 dark:text-white">
                          {sec.name || sec.id}
                        </p>
                        <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">
                          {Number(avail).toLocaleString()} available of{' '}
                          {Number(total).toLocaleString()} seats
                        </p>
                      </div>
                      <div className="flex items-center gap-4">
                        <span className="font-mono text-base font-bold text-zinc-950 dark:text-white">
                          {formatCurrency(sec.price)}
                        </span>
                        <Link to={`/events/${event.id}/seats?section=${encodeURIComponent(sec.id)}`}>
                          <Button variant="outline" size="sm">
                            Choose Section
                          </Button>
                        </Link>
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>
          </div>

          {/* Sticky Action Card */}
          <aside className="lg:col-span-5">
            <div className="sticky top-24 rounded-2xl border border-zinc-200 dark:border-white/10 bg-white dark:bg-zinc-900/90 p-6 shadow-lg shadow-black/5 dark:shadow-black/30 space-y-5">
              <div className="flex items-baseline justify-between">
                <div>
                  <span className="text-xs uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
                    Tickets starting from
                  </span>
                  <p className="font-mono text-3xl font-bold text-zinc-950 dark:text-white mt-0.5">
                    {formatCurrency(event.startingPrice)}
                  </p>
                </div>
                {typeof event.availableSeats === 'number' && (
                  <Badge tone="success">
                    <Users className="h-3 w-3" />
                    {event.availableSeats.toLocaleString()} open
                  </Badge>
                )}
              </div>

              <div className="rounded-xl bg-zinc-50 dark:bg-zinc-950 border border-zinc-200/80 dark:border-white/8 p-4 space-y-2.5 text-xs text-zinc-600 dark:text-zinc-400">
                <div className="flex items-start gap-2">
                  <ShieldCheck className="h-4 w-4 text-emerald-500 shrink-0 mt-0.5" />
                  <span>
                    Interactive venue seat map with live availability updates and 5-minute checkout
                    holds.
                  </span>
                </div>
              </div>

              <Link to={`/events/${event.id}/seats`} className="block">
                <Button variant="primary" size="lg" className="w-full">
                  <Ticket className="h-4 w-4" />
                  Book Tickets — Open Seat Map
                </Button>
              </Link>
            </div>
          </aside>
        </div>
      </div>
    </div>
  );
}
