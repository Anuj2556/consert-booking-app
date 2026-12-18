import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useLocation, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { ArrowLeft, Radio, Wifi, WifiOff } from 'lucide-react';
import { toast } from 'sonner';
import { eventApi } from '../api/eventApi';
import { bookingApi } from '../api/bookingApi';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { useBooking } from '../context/BookingContext';
import { useSeatSocket } from '../hooks/useSeatSocket';
import { MAX_SEATS_PER_BOOKING, SEAT_STATUS } from '../utils/constants';
import { formatEventDate, formatEventTime } from '../utils/formatters';
import { ArenaOverviewMap } from '../components/seats/ArenaOverviewMap';
import { CanvasSeatMap } from '../components/seats/CanvasSeatMap';
import { SeatLegend } from '../components/seats/SeatLegend';
import { BookingSummaryPanel } from '../components/seats/BookingSummaryPanel';
import { ConfirmDialog } from '../components/common/ConfirmDialog';
import { Badge } from '../components/common/Badge';
import { Skeleton } from '../components/common/Skeleton';
import { ErrorState } from '../components/common/ErrorState';

export function SeatSelection() {
  const { eventId } = useParams();
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();
  const location = useLocation();
  const queryClient = useQueryClient();

  const { user, isAuthenticated, demoMode } = useAuth();
  const { isDark } = useTheme();
  const { setActiveHold } = useBooking();

  const initialSection = searchParams.get('section') || 'all';
  const [activeSection, setActiveSection] = useState(initialSection);
  const [selectedSeats, setSelectedSeats] = useState([]);
  const [confirmClearOpen, setConfirmClearOpen] = useState(false);
  const [submittingHold, setSubmittingHold] = useState(false);

  useEffect(() => {
    const paramSec = searchParams.get('section') || 'all';
    setActiveSection(paramSec);
  }, [searchParams]);

  const handleSelectSection = (sec) => {
    setActiveSection(sec);
    if (sec === 'all') {
      searchParams.delete('section');
      setSearchParams(searchParams, { replace: true });
    } else {
      setSearchParams({ section: sec }, { replace: true });
    }
  };

  const eventQuery = useQuery({
    queryKey: ['event', eventId],
    queryFn: () => eventApi.getEventById(eventId),
    enabled: Boolean(eventId),
  });

  // Always load full arena seat dataset or section-filtered chunk cleanly.
  // For 50,000-seat demo & full-stadium navigation, queryKey uses 'all' and CanvasSeatMap
  // filters/focuses sections smoothly without redundant refetches.
  const seatsQuery = useQuery({
    queryKey: ['event-seats', eventId],
    queryFn: () => eventApi.getEventSeats(eventId),
    enabled: Boolean(eventId),
    staleTime: 15_000,
  });

  const allSeats = seatsQuery.data?.seats || [];
  const sectionsMeta = seatsQuery.data?.sections || eventQuery.data?.event?.sections || [];

  const visibleSeats = useMemo(() => {
    if (activeSection === 'all') return allSeats;
    return allSeats.filter((s) => s.section === activeSection);
  }, [allSeats, activeSection]);

  const selectedSeatIdsSet = useMemo(
    () => new Set(selectedSeats.map((s) => s.id)),
    [selectedSeats]
  );

  // Apply real-time socket updates into React Query cache without wiping user's valid selections
  const applySocketBatch = useCallback(
    (updatesMap, actorUserId = null) => {
      if (!updatesMap || updatesMap.size === 0) return;

      queryClient.setQueryData(['event-seats', eventId], (prev) => {
        if (!prev?.seats) return prev;
        const updatedSeats = prev.seats.map((seat) => {
          const nextStatus = updatesMap.get(seat.id);
          if (!nextStatus) return seat;
          return {
            ...seat,
            status: nextStatus,
            heldBy: nextStatus === SEAT_STATUS.HELD ? actorUserId : null,
          };
        });
        return { ...prev, seats: updatedSeats };
      });

      const lostSeats = selectedSeats.filter((s) => {
        const st = updatesMap.get(s.id);
        if (!st) return false;
        if (st === SEAT_STATUS.SOLD) return true;
        if (st === SEAT_STATUS.HELD && (!user?.id || actorUserId !== user.id)) return true;
        return false;
      });

      if (lostSeats.length > 0) {
        const lostIds = new Set(lostSeats.map((s) => s.id));
        setSelectedSeats((prev) => prev.filter((s) => !lostIds.has(s.id)));
        toast.warning(
          'One or more of your selected seats were just reserved or sold by another fan.'
        );
      }
    },
    [eventId, queryClient, selectedSeats, user?.id]
  );

  const applySocketSeatUpdate = useCallback(
    (payload, nextStatus) => {
      const ids = Array.isArray(payload?.seatIds)
        ? payload.seatIds
        : payload?.seatId
        ? [payload.seatId]
        : [];
      const map = new Map();
      ids.forEach((id) => map.set(String(id), nextStatus));
      applySocketBatch(map, payload?.heldBy || payload?.userId || null);
    },
    [applySocketBatch]
  );

  const handleBackendSeatsUpdated = useCallback(
    (payload) => {
      if (!Array.isArray(payload?.seats)) return;
      const map = new Map();
      payload.seats.forEach((s) => {
        const id = String(s.seatId || s._id || s.id);
        const normalized = String(s.status || '').toLowerCase();
        if (id && normalized) {
          map.set(id, normalized);
        }
      });
      applySocketBatch(map, null);
    },
    [applySocketBatch]
  );

  const { socketStatus } = useSeatSocket({
    eventId,
    enabled: Boolean(eventId),
    isDemoMode: demoMode.active,
    isAuthenticated,
    onSeatsUpdated: handleBackendSeatsUpdated,
    onSeatHeld: (payload) => applySocketSeatUpdate(payload, SEAT_STATUS.HELD),
    onSeatAvailable: (payload) => applySocketSeatUpdate(payload, SEAT_STATUS.AVAILABLE),
    onSeatSold: (payload) => applySocketSeatUpdate(payload, SEAT_STATUS.SOLD),
  });

  // Compute live legend counts from visible seats (or full arena)
  const legendCounts = useMemo(() => {
    let available = 0;
    let sold = 0;
    let held = 0;
    let selected = 0;

    for (let i = 0; i < visibleSeats.length; i += 1) {
      const s = visibleSeats[i];
      if (selectedSeatIdsSet.has(s.id)) {
        selected += 1;
      } else if (s.status === SEAT_STATUS.SOLD) {
        sold += 1;
      } else if (s.status === SEAT_STATUS.HELD) {
        if (user?.id && s.heldBy === user.id) {
          selected += 1;
        } else {
          held += 1;
        }
      } else {
        available += 1;
      }
    }

    return { available, sold, held, selected };
  }, [visibleSeats, selectedSeatIdsSet, user?.id]);

  const handleToggleSeat = useCallback(
    (seat) => {
      if (!seat) return;

      if (seat.status === SEAT_STATUS.SOLD) {
        toast.error(`Row ${seat.row} Seat #${seat.seatNumber} is already sold.`);
        return;
      }

      if (seat.status === SEAT_STATUS.HELD && (!user?.id || seat.heldBy !== user.id)) {
        toast.warning(`Row ${seat.row} Seat #${seat.seatNumber} is currently held by another fan.`);
        return;
      }

      setSelectedSeats((prev) => {
        const exists = prev.some((s) => s.id === seat.id);
        if (exists) {
          return prev.filter((s) => s.id !== seat.id);
        }
        if (prev.length >= MAX_SEATS_PER_BOOKING) {
          toast.warning(`You can select a maximum of ${MAX_SEATS_PER_BOOKING} seats per booking.`);
          return prev;
        }
        return [...prev, seat];
      });
    },
    [user?.id]
  );

  const handleProceedToCheckout = async () => {
    if (selectedSeats.length === 0) return;

    if (!isAuthenticated) {
      toast.info('Please sign in to lock your seats for 5 minutes.');
      navigate('/login', { state: { from: location } });
      return;
    }

    setSubmittingHold(true);
    try {
      const seatIds = selectedSeats.map((s) => s.id);
      const holdResponse = await bookingApi.holdSeats({
        eventId,
        seatIds,
        userId: user?.id,
      });

      const eventSnapshot = holdResponse.event || eventQuery.data?.event;
      setActiveHold({
        holdId: holdResponse.holdId,
        expiresAt: holdResponse.expiresAt,
        eventId,
        event: eventSnapshot,
        seats: holdResponse.seats?.length ? holdResponse.seats : selectedSeats,
        totalAmount:
          typeof holdResponse.totalAmount === 'number'
            ? holdResponse.totalAmount
            : selectedSeats.reduce((sum, s) => sum + Number(s.price || 0), 0),
        isDemo: Boolean(holdResponse.isDemo),
      });

      await queryClient.invalidateQueries({ queryKey: ['event-seats', eventId] });
      await queryClient.invalidateQueries({ queryKey: ['event', eventId] });
      toast.success('Seats locked for 5 minutes! Complete your demo checkout.');
      navigate('/checkout');
    } catch (err) {
      if (err?.conflictSeatIds?.length) {
        const conflictSet = new Set(err.conflictSeatIds);
        setSelectedSeats((prev) => prev.filter((s) => !conflictSet.has(s.id)));
        queryClient.invalidateQueries({ queryKey: ['event-seats', eventId] });
      }
      toast.error(err?.message || 'Could not hold selected seats. Please try again.');
    } finally {
      setSubmittingHold(false);
    }
  };

  if (eventQuery.isLoading || seatsQuery.isLoading) {
    return (
      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 space-y-5">
        <Skeleton className="h-12 w-80" />
        <Skeleton className="h-14 w-full" />
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <Skeleton className="h-[580px] lg:col-span-8" />
          <Skeleton className="h-[580px] lg:col-span-4" />
        </div>
      </div>
    );
  }

  if (eventQuery.isError || seatsQuery.isError) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16">
        <ErrorState
          title="Unable to load arena seating map"
          message={eventQuery.error?.message || seatsQuery.error?.message}
          onRetry={() => {
            eventQuery.refetch();
            seatsQuery.refetch();
          }}
        />
      </div>
    );
  }

  const event = eventQuery.data?.event;

  return (
    <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8 pb-20 space-y-5">
      {/* Top Breadcrumb & Event Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <Link
            to={`/events/${eventId}`}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-zinc-500 dark:text-zinc-400 hover:text-zinc-950 dark:hover:text-white mb-1.5"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to Event Details
          </Link>
          <h1 className="font-display text-2xl font-bold tracking-tight text-zinc-950 dark:text-white">
            {event?.title}
          </h1>
          <p className="text-xs sm:text-sm text-zinc-600 dark:text-zinc-400 mt-0.5">
            {event?.artist} • {event?.venue}
            {event?.city ? `, ${event.city}` : ''} • {formatEventDate(event?.date)}{' '}
            {formatEventTime(event?.date)}
          </p>
        </div>

        <div className="flex items-center gap-2 self-start sm:self-auto">
          {socketStatus === 'connected' ? (
            <Badge tone="success">
              <Wifi className="h-3 w-3" />
              Live Socket Connected
            </Badge>
          ) : socketStatus === 'demo' ? (
            <Badge tone="warning">
              <Radio className="h-3 w-3" />
              Demo Live Arena
            </Badge>
          ) : socketStatus === 'unauthenticated' ? (
            <Badge tone="neutral">
              <WifiOff className="h-3 w-3" />
              Sign in for Live Updates
            </Badge>
          ) : (
            <Badge tone="neutral">
              <WifiOff className="h-3 w-3" />
              Polling Mode
            </Badge>
          )}
        </div>
      </div>

      {/* Seat Color Legend */}
      <SeatLegend counts={legendCounts} />

      {/* Section Filter Tabs */}
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => handleSelectSection('all')}
          className={`rounded-xl px-3.5 py-2 text-xs font-semibold transition-colors cursor-pointer ${
            activeSection === 'all'
              ? 'bg-rose-600 text-white'
              : 'border border-zinc-200 dark:border-white/10 bg-white dark:bg-zinc-900 text-zinc-700 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800'
          }`}
        >
          All Sections ({allSeats.length.toLocaleString()})
        </button>
        {sectionsMeta.map((sec) => {
          const active = activeSection === sec.id;
          const total = sec.totalSeats || sec.rows * sec.seatsPerRow;
          return (
            <button
              key={sec.id}
              type="button"
              onClick={() => handleSelectSection(sec.id)}
              className={`rounded-xl px-3.5 py-2 text-xs font-semibold transition-colors cursor-pointer ${
                active
                  ? 'bg-rose-600 text-white'
                  : 'border border-zinc-200 dark:border-white/10 bg-white dark:bg-zinc-900 text-zinc-700 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800'
              }`}
            >
              {sec.name || sec.id} ({Number(total).toLocaleString()})
            </button>
          );
        })}
      </div>

      {/* Main Seat Map + Sidebar */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 items-start">
        <div className="lg:col-span-8 space-y-4">
          <CanvasSeatMap
            seats={visibleSeats}
            sections={sectionsMeta}
            activeSection={activeSection}
            selectedSeatIdsSet={selectedSeatIdsSet}
            currentUserId={user?.id}
            isDark={isDark}
            onToggleSeat={handleToggleSeat}
          />
        </div>

        <aside className="lg:col-span-4 space-y-4 lg:sticky lg:top-20">
          <ArenaOverviewMap
            sections={sectionsMeta}
            activeSection={activeSection}
            onSelectSection={handleSelectSection}
          />

          <BookingSummaryPanel
            event={event}
            selectedSeats={selectedSeats}
            submittingHold={submittingHold}
            onRemoveSeat={(seat) =>
              setSelectedSeats((prev) => prev.filter((s) => s.id !== seat.id))
            }
            onRequestClear={() => setConfirmClearOpen(true)}
            onProceedToCheckout={handleProceedToCheckout}
          />
        </aside>
      </div>

      <ConfirmDialog
        open={confirmClearOpen}
        title="Clear selected seats?"
        description={`This will deselect all ${selectedSeats.length} seat(s) currently in your list.`}
        confirmLabel="Clear Selection"
        variant="danger"
        onConfirm={() => {
          setSelectedSeats([]);
          setConfirmClearOpen(false);
          toast.info('Seat selection cleared.');
        }}
        onCancel={() => setConfirmClearOpen(false)}
      />
    </div>
  );
}
