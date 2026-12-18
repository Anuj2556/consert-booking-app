import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Calendar, Grid, MapPin, Plus, Star } from 'lucide-react';
import { toast } from 'sonner';
import { eventApi } from '../api/eventApi';
import { adminApi } from '../api/adminApi';
import { formatCurrency, formatEventDate } from '../utils/formatters';
import { AdminNav } from '../components/layout/AdminNav';
import { Button } from '../components/common/Button';
import { Badge } from '../components/common/Badge';
import { ConfirmDialog } from '../components/common/ConfirmDialog';
import { Skeleton } from '../components/common/Skeleton';

export function AdminEvents() {
  const queryClient = useQueryClient();
  const [confirmGenEvent, setConfirmGenEvent] = useState(null);
  const [busyId, setBusyId] = useState('');

  const { data, isLoading } = useQuery({
    queryKey: ['events'],
    queryFn: () => eventApi.getEvents(),
  });

  const events = data?.events || [];

  const handleToggleFeatured = async (evt) => {
    setBusyId(evt.id);
    try {
      await adminApi.updateEvent(evt.id, { featured: !evt.featured });
      await queryClient.invalidateQueries({ queryKey: ['events'] });
      toast.success(evt.featured ? 'Removed from featured.' : 'Marked as featured.');
    } catch (err) {
      toast.error(err?.message || 'Could not update event.');
    } finally {
      setBusyId('');
    }
  };

  const handleGenerateSeats = async () => {
    if (!confirmGenEvent) return;
    setBusyId(confirmGenEvent.id);
    try {
      const sections =
        confirmGenEvent.sections?.length > 0
          ? confirmGenEvent.sections
          : [
              { name: 'VIP', rows: 10, seatsPerRow: 40, price: 12000 },
              { name: 'Premium', rows: 20, seatsPerRow: 60, price: 7000 },
              { name: 'Gold', rows: 25, seatsPerRow: 80, price: 4000 },
              { name: 'General', rows: 30, seatsPerRow: 100, price: 2000 },
            ];
      await adminApi.generateSeats(confirmGenEvent.id, { sections });
      await queryClient.invalidateQueries({ queryKey: ['event-seats', confirmGenEvent.id] });
      await queryClient.invalidateQueries({ queryKey: ['admin-event-stats', confirmGenEvent.id] });
      toast.success(`Seats synchronized for ${confirmGenEvent.title}`);
      setConfirmGenEvent(null);
    } catch (err) {
      toast.error(err?.message || 'Seat generation failed.');
    } finally {
      setBusyId('');
    }
  };

  return (
    <div className="pb-20">
      <AdminNav />

      <div className="mx-auto max-w-7xl px-4 pt-8 sm:px-6 lg:px-8 space-y-6">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-lg font-bold text-zinc-950 dark:text-white">
            Manage Concerts ({events.length})
          </h2>
          <Link to="/admin/events/create">
            <Button variant="primary" size="sm">
              <Plus className="h-4 w-4" />
              New Event
            </Button>
          </Link>
        </div>

        {isLoading ? (
          <div className="space-y-3">
            <Skeleton className="h-24" />
            <Skeleton className="h-24" />
          </div>
        ) : (
          <div className="space-y-4">
            {events.map((evt) => (
              <div
                key={evt.id}
                className="rounded-2xl border border-zinc-200 dark:border-white/10 bg-white dark:bg-zinc-900/75 p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4"
              >
                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="font-display text-base font-bold text-zinc-950 dark:text-white">
                      {evt.title}
                    </h3>
                    {evt.featured && <Badge tone="accent">Featured</Badge>}
                    <Badge tone="neutral">{evt.category}</Badge>
                  </div>
                  <div className="flex flex-wrap gap-x-5 gap-y-1 text-xs text-zinc-500 dark:text-zinc-400">
                    <span>{evt.artist}</span>
                    <span className="inline-flex items-center gap-1">
                      <Calendar className="h-3.5 w-3.5" />
                      {formatEventDate(evt.date)}
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <MapPin className="h-3.5 w-3.5" />
                      {evt.venue}, {evt.city}
                    </span>
                    <span>
                      From <strong className="font-mono">{formatCurrency(evt.startingPrice)}</strong>
                    </span>
                    <span>{Number(evt.totalCapacity || 0).toLocaleString()} seats</span>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    loading={busyId === evt.id}
                    onClick={() => handleToggleFeatured(evt)}
                  >
                    <Star className="h-3.5 w-3.5" />
                    {evt.featured ? 'Unfeature' : 'Feature'}
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    loading={busyId === evt.id}
                    onClick={() => setConfirmGenEvent(evt)}
                  >
                    <Grid className="h-3.5 w-3.5" />
                    Generate Seats
                  </Button>
                  <Link to={`/events/${evt.id}/seats`}>
                    <Button variant="secondary" size="sm">
                      Open Map
                    </Button>
                  </Link>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <ConfirmDialog
        open={Boolean(confirmGenEvent)}
        title="Generate / Sync Arena Seats?"
        description={`Trigger seat generation for "${confirmGenEvent?.title}" across all configured tiers?`}
        confirmLabel="Generate Seats"
        loading={Boolean(busyId)}
        onConfirm={handleGenerateSeats}
        onCancel={() => setConfirmGenEvent(null)}
      />
    </div>
  );
}
