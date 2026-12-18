import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowUpRight, Calendar, MapPin, Users } from 'lucide-react';
import { formatCurrency, formatEventDate } from '../../utils/formatters';
import { Badge } from '../common/Badge';

export function EventCard({ event }) {
  const [imgError, setImgError] = useState(false);

  return (
    <article className="group flex flex-col overflow-hidden rounded-2xl border border-zinc-200 dark:border-white/10 bg-white dark:bg-zinc-900/70 transition-all duration-200 hover:-translate-y-0.5 hover:border-zinc-300 dark:hover:border-white/20 hover:shadow-xl hover:shadow-black/10 dark:hover:shadow-black/40">
      <Link to={`/events/${event.id}`} className="relative block aspect-[16/10] overflow-hidden bg-zinc-900">
        {!imgError && event.posterUrl ? (
          <img
            src={event.posterUrl}
            alt={`${event.title} concert poster`}
            onError={() => setImgError(true)}
            loading="lazy"
            className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center bg-zinc-900 text-zinc-400">
            <span className="font-display text-lg font-bold tracking-tight">{event.artist}</span>
          </div>
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-zinc-950/85 via-zinc-950/20 to-transparent" />

        <div className="absolute left-3.5 top-3.5 flex flex-wrap gap-2">
          {event.badge && (
            <Badge tone="accent" className="bg-zinc-950/80 text-rose-300 border-rose-500/40 backdrop-blur-xs">
              {event.badge}
            </Badge>
          )}
        </div>

        <div className="absolute bottom-3.5 left-3.5 right-3.5 flex items-end justify-between gap-2">
          <p className="text-xs font-medium uppercase tracking-wider text-zinc-300">
            {event.artist}
          </p>
          {event.totalCapacity && (
            <span className="inline-flex items-center gap-1 rounded-full bg-zinc-950/75 px-2 py-0.5 text-[11px] font-medium text-zinc-200 border border-white/10">
              <Users className="h-3 w-3 text-rose-400" />
              {Number(event.totalCapacity).toLocaleString()} seats
            </span>
          )}
        </div>
      </Link>

      <div className="flex flex-1 flex-col p-5">
        <Link to={`/events/${event.id}`}>
          <h3 className="font-display text-lg font-bold tracking-tight text-zinc-950 dark:text-white group-hover:text-rose-500 transition-colors line-clamp-1">
            {event.title}
          </h3>
        </Link>

        <div className="mt-3 space-y-1.5 text-sm text-zinc-600 dark:text-zinc-400">
          <div className="flex items-center gap-2">
            <Calendar className="h-4 w-4 shrink-0 text-zinc-400 dark:text-zinc-500" />
            <span>{formatEventDate(event.date)}</span>
          </div>
          <div className="flex items-center gap-2">
            <MapPin className="h-4 w-4 shrink-0 text-zinc-400 dark:text-zinc-500" />
            <span className="truncate">
              {event.venue}
              {event.city ? `, ${event.city}` : ''}
            </span>
          </div>
        </div>

        <div className="mt-auto pt-5 flex items-center justify-between border-t border-zinc-100 dark:border-white/8">
          <div>
            <span className="block text-[11px] uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
              Starting from
            </span>
            <span className="font-mono text-base font-bold text-zinc-950 dark:text-white">
              {formatCurrency(event.startingPrice)}
            </span>
          </div>

          <Link
            to={`/events/${event.id}`}
            className="inline-flex items-center gap-1.5 rounded-xl bg-zinc-900 dark:bg-white/10 hover:bg-rose-600 dark:hover:bg-rose-600 px-3.5 py-2 text-xs font-semibold text-white transition-colors"
          >
            Book Tickets
            <ArrowUpRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      </div>
    </article>
  );
}
