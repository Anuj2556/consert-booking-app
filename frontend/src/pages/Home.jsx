import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import {
  ArrowRight,
  Calendar,
  MapPin,
  Search,
  Sparkles,
  Ticket,
  Users,
} from 'lucide-react';
import { eventApi } from '../api/eventApi';
import { POPULAR_ARTISTS } from '../api/demoData';
import { EVENT_CATEGORIES } from '../utils/constants';
import { formatCurrency, formatEventDate, formatEventTime } from '../utils/formatters';
import { EventCard } from '../components/events/EventCard';
import { ArtistCard } from '../components/events/ArtistCard';
import { Button } from '../components/common/Button';
import { Badge } from '../components/common/Badge';
import { EventCardSkeleton } from '../components/common/Skeleton';
import { EmptyState } from '../components/common/EmptyState';
import { ErrorState } from '../components/common/ErrorState';

export function Home() {
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');

  const { data, isLoading, isError, error, refetch } = useQuery({
    queryKey: ['events'],
    queryFn: () => eventApi.getEvents(),
  });

  const events = data?.events || [];

  const heroEvent = useMemo(() => {
    return events.find((e) => e.featured) || events[0] || null;
  }, [events]);

  const featuredEvents = useMemo(() => {
    return events.filter((e) => e.featured).slice(0, 3);
  }, [events]);

  const filteredEvents = useMemo(() => {
    return events.filter((evt) => {
      const matchesCat =
        selectedCategory === 'all' ||
        (evt.category || '').toLowerCase() === selectedCategory.toLowerCase();
      const q = searchQuery.trim().toLowerCase();
      const matchesQuery =
        !q ||
        evt.title?.toLowerCase().includes(q) ||
        evt.artist?.toLowerCase().includes(q) ||
        evt.venue?.toLowerCase().includes(q) ||
        evt.city?.toLowerCase().includes(q);
      return matchesCat && matchesQuery;
    });
  }, [events, selectedCategory, searchQuery]);

  return (
    <div className="pb-20">
      {/* Hero Section */}
      <section className="relative overflow-hidden border-b border-zinc-200 dark:border-white/8 bg-zinc-950 text-white">
        {heroEvent?.posterUrl && (
          <img
            src={heroEvent.posterUrl}
            alt={heroEvent.title}
            className="absolute inset-0 h-full w-full object-cover opacity-35"
          />
        )}
        <div className="absolute inset-0 bg-gradient-to-r from-zinc-950 via-zinc-950/90 to-zinc-950/55" />
        <div className="absolute inset-0 bg-gradient-to-t from-zinc-950 via-transparent to-zinc-950/40" />

        <div className="relative mx-auto max-w-7xl px-4 py-16 sm:px-6 sm:py-24 lg:px-8">
          <div className="grid grid-cols-1 items-end gap-10 lg:grid-cols-12">
            <div className="lg:col-span-8 space-y-6">
              <div className="flex flex-wrap items-center gap-2.5">
                <Badge tone="accent" className="bg-rose-500/20 text-rose-200 border-rose-500/40">
                  <Sparkles className="h-3 w-3" />
                  Featured Arena Experience
                </Badge>
                {heroEvent?.totalCapacity && (
                  <Badge tone="neutral" className="bg-white/10 text-zinc-200 border-white/15">
                    <Users className="h-3 w-3" />
                    {Number(heroEvent.totalCapacity).toLocaleString()}-Seat Interactive Map
                  </Badge>
                )}
              </div>

              <h1 className="font-display text-4xl font-extrabold tracking-tight text-white sm:text-5xl lg:text-6xl leading-[1.08]">
                {heroEvent ? heroEvent.title : 'Live Music, Engineered at Stadium Scale.'}
              </h1>

              <p className="max-w-2xl text-base sm:text-lg text-zinc-300 leading-relaxed">
                {heroEvent
                  ? heroEvent.description
                  : 'Explore sold-out stadium tours, intimate orchestral halls, and interactive seat selection with real-time socket locks.'}
              </p>

              {heroEvent && (
                <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-sm text-zinc-300">
                  <span className="inline-flex items-center gap-2">
                    <Calendar className="h-4 w-4 text-rose-400" />
                    {formatEventDate(heroEvent.date)} • {formatEventTime(heroEvent.date)}
                  </span>
                  <span className="inline-flex items-center gap-2">
                    <MapPin className="h-4 w-4 text-rose-400" />
                    {heroEvent.venue}, {heroEvent.city}
                  </span>
                </div>
              )}

              <div className="flex flex-wrap items-center gap-3 pt-2">
                {heroEvent ? (
                  <>
                    <Link to={`/events/${heroEvent.id}/seats`}>
                      <Button variant="primary" size="lg">
                        <Ticket className="h-4 w-4" />
                        Select Seats Now
                      </Button>
                    </Link>
                    <Link to={`/events/${heroEvent.id}`}>
                      <Button
                        variant="outline"
                        size="lg"
                        className="border-white/20 text-white hover:bg-white/10"
                      >
                        Event Details
                        <ArrowRight className="h-4 w-4" />
                      </Button>
                    </Link>
                  </>
                ) : (
                  <a href="#upcoming-concerts">
                    <Button variant="primary" size="lg">
                      Browse Concerts
                    </Button>
                  </a>
                )}
              </div>
            </div>

            {heroEvent && (
              <div className="lg:col-span-4">
                <div className="rounded-2xl border border-white/12 bg-zinc-900/85 p-5 backdrop-blur-sm">
                  <p className="text-xs font-semibold uppercase tracking-wider text-zinc-400">
                    Headliner
                  </p>
                  <p className="mt-1 font-display text-xl font-bold text-white">
                    {heroEvent.artist}
                  </p>
                  <div className="mt-4 grid grid-cols-2 gap-4 border-t border-white/10 pt-4">
                    <div>
                      <span className="text-xs text-zinc-400">Tickets from</span>
                      <p className="font-mono text-lg font-bold text-white">
                        {formatCurrency(heroEvent.startingPrice)}
                      </p>
                    </div>
                    <div>
                      <span className="text-xs text-zinc-400">Seat Hold Window</span>
                      <p className="font-mono text-lg font-bold text-emerald-400">5:00 min</p>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Search & Category Filter Bar */}
      <section className="mx-auto max-w-7xl px-4 pt-10 sm:px-6 lg:px-8">
        <div className="rounded-2xl border border-zinc-200 dark:border-white/10 bg-white dark:bg-zinc-900/70 p-4 sm:p-5 shadow-xs">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
            <div className="relative flex-1 max-w-xl">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search by artist, tour, venue, or city..."
                aria-label="Search concerts"
                className="h-11 w-full rounded-xl border border-zinc-200 dark:border-white/10 bg-zinc-50 dark:bg-zinc-950 pl-10 pr-4 text-sm text-zinc-950 dark:text-zinc-100 placeholder:text-zinc-400 focus:border-rose-500 focus:outline-none focus:ring-2 focus:ring-rose-500/20"
              />
            </div>

            <div className="flex items-center gap-2 overflow-x-auto pb-1 lg:pb-0">
              {EVENT_CATEGORIES.map((cat) => {
                const active = selectedCategory === cat.id;
                return (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => setSelectedCategory(cat.id)}
                    className={`shrink-0 rounded-xl px-3.5 py-2 text-xs font-medium transition-colors cursor-pointer ${
                      active
                        ? 'bg-rose-600 text-white'
                        : 'bg-zinc-100 dark:bg-zinc-800/80 text-zinc-700 dark:text-zinc-300 hover:bg-zinc-200 dark:hover:bg-zinc-800'
                    }`}
                  >
                    {cat.label}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      {/* Featured Concerts */}
      {!searchQuery && selectedCategory === 'all' && featuredEvents.length > 0 && (
        <section className="mx-auto max-w-7xl px-4 pt-12 sm:px-6 lg:px-8">
          <div className="flex items-end justify-between mb-6">
            <div>
              <p className="text-xs font-semibold uppercase tracking-widest text-rose-500">
                Curated Headliners
              </p>
              <h2 className="mt-1 font-display text-2xl font-bold tracking-tight text-zinc-950 dark:text-white">
                Featured Concerts
              </h2>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
            {featuredEvents.map((event) => (
              <EventCard key={event.id} event={event} />
            ))}
          </div>
        </section>
      )}

      {/* Upcoming Concerts */}
      <section id="upcoming-concerts" className="mx-auto max-w-7xl px-4 pt-14 sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-end justify-between gap-4 mb-6">
          <div>
            <p className="text-xs font-semibold uppercase tracking-widest text-zinc-500 dark:text-zinc-400">
              Live Schedule
            </p>
            <h2 className="mt-1 font-display text-2xl font-bold tracking-tight text-zinc-950 dark:text-white">
              {selectedCategory === 'all'
                ? 'Upcoming Concerts'
                : EVENT_CATEGORIES.find((c) => c.id === selectedCategory)?.label ||
                  'Upcoming Concerts'}
            </h2>
          </div>
          {events.length > 0 && (
            <span className="text-sm text-zinc-500 dark:text-zinc-400">
              Showing {filteredEvents.length} of {events.length} events
            </span>
          )}
        </div>

        {isLoading ? (
          <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
            <EventCardSkeleton />
            <EventCardSkeleton />
            <EventCardSkeleton />
          </div>
        ) : isError ? (
          <ErrorState
            title="Could not fetch concerts"
            message={error?.message}
            onRetry={() => refetch()}
          />
        ) : filteredEvents.length === 0 ? (
          <EmptyState
            title="No concerts match your filter"
            description="Try clearing your search query or switching to All Concerts."
            action={
              <Button
                variant="outline"
                onClick={() => {
                  setSelectedCategory('all');
                  setSearchQuery('');
                }}
              >
                Reset Filters
              </Button>
            }
          />
        ) : (
          <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
            {filteredEvents.map((event) => (
              <EventCard key={event.id} event={event} />
            ))}
          </div>
        )}
      </section>

      {/* Popular Artists */}
      <section className="mx-auto max-w-7xl px-4 pt-16 sm:px-6 lg:px-8">
        <div className="mb-6">
          <p className="text-xs font-semibold uppercase tracking-widest text-zinc-500 dark:text-zinc-400">
            Trending On Tour
          </p>
          <h2 className="mt-1 font-display text-2xl font-bold tracking-tight text-zinc-950 dark:text-white">
            Popular Artists
          </h2>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {POPULAR_ARTISTS.map((artist) => (
            <ArtistCard
              key={artist.id}
              artist={artist}
              onSelect={(a) => {
                setSearchQuery(a.name);
                document.getElementById('upcoming-concerts')?.scrollIntoView({ behavior: 'smooth' });
              }}
            />
          ))}
        </div>
      </section>

      {/* Arena Scale Callout */}
      <section className="mx-auto max-w-7xl px-4 pt-16 sm:px-6 lg:px-8">
        <div className="rounded-3xl border border-zinc-200 dark:border-white/10 bg-zinc-900 text-white p-8 sm:p-10 flex flex-col lg:flex-row items-start lg:items-center justify-between gap-8">
          <div className="space-y-2 max-w-2xl">
            <Badge tone="accent" className="bg-rose-500/20 text-rose-200 border-rose-500/40">
              High-Density Arena Seat Engine
            </Badge>
            <h3 className="font-display text-2xl sm:text-3xl font-bold tracking-tight">
              Reserve up to 6 exact seats across 50,000-capacity stadiums
            </h3>
            <p className="text-sm text-zinc-300 leading-relaxed">
              Zoom and pan across VIP Floor, Premium Lower Bowl, Gold Mid Tier, and General
              Grandstand with real-time Socket.IO seat lock updates and a verified 5-minute hold
              at checkout.
            </p>
          </div>
          <Link to="/events/evt-aurora-2026/seats" className="shrink-0">
            <Button variant="primary" size="lg">
              Launch 50k-Seat Arena Map
              <ArrowRight className="h-4 w-4" />
            </Button>
          </Link>
        </div>
      </section>
    </div>
  );
}
