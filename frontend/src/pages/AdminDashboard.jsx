import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import {
  Activity,
  BarChart3,
  CheckCircle2,
  Clock,
  Plus,
  Ticket,
  Users,
} from 'lucide-react';
import { eventApi } from '../api/eventApi';
import { adminApi } from '../api/adminApi';
import { formatCurrency } from '../utils/formatters';
import { AdminNav } from '../components/layout/AdminNav';
import { Button } from '../components/common/Button';
import { Badge } from '../components/common/Badge';
import { Skeleton } from '../components/common/Skeleton';
import { ErrorState } from '../components/common/ErrorState';

export function AdminDashboard() {
  const eventsQuery = useQuery({
    queryKey: ['events'],
    queryFn: () => eventApi.getEvents(),
  });

  const events = eventsQuery.data?.events || [];
  const [selectedEventId, setSelectedEventId] = useState('');

  useEffect(() => {
    if (!selectedEventId && events.length > 0) {
      setSelectedEventId(events[0].id);
    }
  }, [events, selectedEventId]);

  const statsQuery = useQuery({
    queryKey: ['admin-event-stats', selectedEventId],
    queryFn: () => adminApi.getEventStatistics(selectedEventId),
    enabled: Boolean(selectedEventId),
  });

  const bookingsQuery = useQuery({
    queryKey: ['admin-bookings'],
    queryFn: () => adminApi.getRecentBookings(),
  });

  const stats = statsQuery.data;
  const recentBookings = bookingsQuery.data?.bookings || [];

  return (
    <div className="pb-20">
      <AdminNav />

      <div className="mx-auto max-w-7xl px-4 pt-8 sm:px-6 lg:px-8 space-y-8">
        {/* Event Selector Bar */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 rounded-2xl border border-zinc-200 dark:border-white/10 bg-white dark:bg-zinc-900/70 p-4 sm:p-5">
          <div className="flex items-center gap-3">
            <BarChart3 className="h-5 w-5 text-rose-500" />
            <div>
              <p className="text-xs font-medium text-zinc-500 dark:text-zinc-400">
                Inspecting Live Capacity &amp; Sales For
              </p>
              <select
                value={selectedEventId}
                onChange={(e) => setSelectedEventId(e.target.value)}
                aria-label="Select event for statistics"
                className="mt-1 rounded-xl border border-zinc-200 dark:border-white/10 bg-zinc-50 dark:bg-zinc-950 px-3 py-1.5 text-sm font-semibold text-zinc-950 dark:text-white focus:border-rose-500 focus:outline-none"
              >
                {events.map((evt) => (
                  <option key={evt.id} value={evt.id}>
                    {evt.title} ({evt.city})
                  </option>
                ))}
              </select>
            </div>
          </div>

          <Link to="/admin/events/create">
            <Button variant="primary" size="sm">
              <Plus className="h-4 w-4" />
              Create New Concert
            </Button>
          </Link>
        </div>

        {/* Stat Cards */}
        {statsQuery.isLoading ? (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <Skeleton className="h-28" />
            <Skeleton className="h-28" />
            <Skeleton className="h-28" />
            <Skeleton className="h-28" />
          </div>
        ) : statsQuery.isError ? (
          <ErrorState
            title="Could not load statistics"
            message={statsQuery.error?.message}
            onRetry={() => statsQuery.refetch()}
          />
        ) : (
          stats && (
            <>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                <div className="rounded-2xl border border-zinc-200 dark:border-white/10 bg-white dark:bg-zinc-900/75 p-5">
                  <div className="flex items-center justify-between text-xs text-zinc-500 dark:text-zinc-400">
                    <span>Available Seats</span>
                    <Users className="h-4 w-4 text-emerald-500" />
                  </div>
                  <p className="mt-2 font-mono text-2xl font-bold text-emerald-500">
                    {Number(stats.availableSeats || 0).toLocaleString()}
                  </p>
                  <p className="mt-1 text-xs text-zinc-500">
                    of {Number(stats.totalSeats || 0).toLocaleString()} total capacity
                  </p>
                </div>

                <div className="rounded-2xl border border-zinc-200 dark:border-white/10 bg-white dark:bg-zinc-900/75 p-5">
                  <div className="flex items-center justify-between text-xs text-zinc-500 dark:text-zinc-400">
                    <span>Held Seats (Active)</span>
                    <Clock className="h-4 w-4 text-amber-400" />
                  </div>
                  <p className="mt-2 font-mono text-2xl font-bold text-amber-400">
                    {Number(stats.heldSeats || 0).toLocaleString()}
                  </p>
                  <p className="mt-1 text-xs text-zinc-500">Temporary 5-min reservations</p>
                </div>

                <div className="rounded-2xl border border-zinc-200 dark:border-white/10 bg-white dark:bg-zinc-900/75 p-5">
                  <div className="flex items-center justify-between text-xs text-zinc-500 dark:text-zinc-400">
                    <span>Sold Seats</span>
                    <CheckCircle2 className="h-4 w-4 text-rose-500" />
                  </div>
                  <p className="mt-2 font-mono text-2xl font-bold text-rose-500">
                    {Number(stats.soldSeats || 0).toLocaleString()}
                  </p>
                  <p className="mt-1 text-xs text-zinc-500">
                    {stats.totalSeats
                      ? `${Math.round((stats.soldSeats / stats.totalSeats) * 100)}% sold`
                      : 'Confirmed inventory'}
                  </p>
                </div>

                <div className="rounded-2xl border border-zinc-200 dark:border-white/10 bg-white dark:bg-zinc-900/75 p-5">
                  <div className="flex items-center justify-between text-xs text-zinc-500 dark:text-zinc-400">
                    <span>Estimated Revenue</span>
                    <Activity className="h-4 w-4 text-blue-500" />
                  </div>
                  <p className="mt-2 font-mono text-2xl font-bold text-zinc-950 dark:text-white">
                    {formatCurrency(stats.estimatedRevenue || 0)}
                  </p>
                  <p className="mt-1 text-xs text-zinc-500">
                    {recentBookings.length} total platform bookings
                  </p>
                </div>
              </div>

              {/* Section Inventory Breakdown */}
              <section className="rounded-2xl border border-zinc-200 dark:border-white/10 bg-white dark:bg-zinc-900/75 p-6">
                <h2 className="font-display text-base font-bold text-zinc-950 dark:text-white mb-4">
                  Section Breakdown
                </h2>
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead>
                      <tr className="border-b border-zinc-200 dark:border-white/10 text-xs uppercase text-zinc-500 dark:text-zinc-400">
                        <th className="py-2.5 pr-4">Section</th>
                        <th className="py-2.5 px-4">Price</th>
                        <th className="py-2.5 px-4">Available</th>
                        <th className="py-2.5 px-4">Held</th>
                        <th className="py-2.5 px-4">Sold</th>
                        <th className="py-2.5 pl-4 text-right">Total</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-zinc-100 dark:divide-white/5">
                      {(stats.sections || []).map((sec) => (
                        <tr key={sec.id}>
                          <td className="py-3 pr-4 font-semibold text-zinc-950 dark:text-white">
                            {sec.name || sec.id}
                          </td>
                          <td className="py-3 px-4 font-mono">
                            {typeof sec.price === 'number' ? formatCurrency(sec.price) : '—'}
                          </td>
                          <td className="py-3 px-4 font-mono text-emerald-500">
                            {Number(sec.availableSeats || 0).toLocaleString()}
                          </td>
                          <td className="py-3 px-4 font-mono text-amber-400">
                            {Number(sec.heldSeats || 0).toLocaleString()}
                          </td>
                          <td className="py-3 px-4 font-mono text-rose-500">
                            {Number(sec.soldSeats || 0).toLocaleString()}
                          </td>
                          <td className="py-3 pl-4 text-right font-mono text-zinc-600 dark:text-zinc-300">
                            {Number(sec.totalSeats || 0).toLocaleString()}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </section>
            </>
          )
        )}

        {/* Recent Bookings Preview */}
        <section className="rounded-2xl border border-zinc-200 dark:border-white/10 bg-white dark:bg-zinc-900/75 p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-display text-base font-bold text-zinc-950 dark:text-white flex items-center gap-2">
              <Ticket className="h-4 w-4 text-rose-500" />
              Recent Bookings
            </h2>
            <Link to="/admin/bookings" className="text-xs font-semibold text-rose-500 hover:text-rose-400">
              View All
            </Link>
          </div>

          {recentBookings.length === 0 ? (
            <p className="text-sm text-zinc-500">No bookings recorded yet.</p>
          ) : (
            <div className="space-y-2.5">
              {recentBookings.slice(0, 5).map((b) => (
                <div
                  key={b.id || b.bookingReference}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-zinc-200/80 dark:border-white/8 bg-zinc-50 dark:bg-zinc-950/60 px-4 py-3 text-sm"
                >
                  <div>
                    <span className="font-mono text-xs font-bold text-rose-500">
                      {b.bookingReference || b.id}
                    </span>
                    <p className="font-medium text-zinc-950 dark:text-white">{b.eventTitle}</p>
                    <p className="text-xs text-zinc-500">
                      {b.userName || b.userEmail} • {(b.seats || []).length} seat(s)
                    </p>
                  </div>
                  <div className="flex items-center gap-3">
                    <Badge tone="success">{b.status || 'confirmed'}</Badge>
                    <span className="font-mono font-bold text-zinc-950 dark:text-white">
                      {formatCurrency(b.totalAmount)}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
