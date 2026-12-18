import { Link, useLocation, useParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { CheckCircle2, Download, Printer, Ticket } from 'lucide-react';
import { bookingApi } from '../api/bookingApi';
import { TicketPass } from '../components/booking/TicketPass';
import { Button } from '../components/common/Button';
import { Skeleton } from '../components/common/Skeleton';
import { ErrorState } from '../components/common/ErrorState';
import { downloadDemoTicket } from '../utils/ticketPrinter';

export function BookingSuccess() {
  const { bookingId } = useParams();
  const location = useLocation();
  const initialBooking = location.state?.booking || null;

  const { data, isLoading, isError, error, refetch } = useQuery({
    queryKey: ['booking', bookingId],
    queryFn: () => bookingApi.getBookingById(bookingId),
    enabled: Boolean(bookingId),
    initialData: initialBooking ? { booking: initialBooking } : undefined,
  });

  const booking = data?.booking;

  const handleDownloadTicket = () => {
    if (!booking) return;
    downloadDemoTicket(booking);
  };

  if (isLoading && !booking) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-12 space-y-6">
        <Skeleton className="h-16 w-80" />
        <Skeleton className="h-80 w-full rounded-3xl" />
      </div>
    );
  }

  if (isError && !booking) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-16">
        <ErrorState
          title="Could not retrieve booking confirmation"
          message={error?.message}
          onRetry={() => refetch()}
        />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6 lg:px-8 pb-20 space-y-8">
      <div className="no-print flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="flex items-start gap-3.5">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-emerald-500/15 text-emerald-500">
            <CheckCircle2 className="h-7 w-7" />
          </div>
          <div>
            <h1 className="font-display text-2xl sm:text-3xl font-bold text-zinc-950 dark:text-white">
              Booking Confirmed
            </h1>
            <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-400">
              Your seats are locked and your digital pass is ready.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap gap-2.5">
          <Button variant="outline" onClick={() => window.print()}>
            <Printer className="h-4 w-4" />
            Print / Save PDF
          </Button>
          <Button variant="primary" onClick={handleDownloadTicket}>
            <Download className="h-4 w-4" />
            Download Ticket
          </Button>
        </div>
      </div>

      <TicketPass booking={booking} />

      <div className="no-print flex flex-wrap items-center justify-between gap-4 pt-2">
        <Link to="/my-bookings">
          <Button variant="secondary">
            <Ticket className="h-4 w-4" />
            View All My Bookings
          </Button>
        </Link>
        <Link to="/">
          <Button variant="ghost">Browse More Concerts</Button>
        </Link>
      </div>
    </div>
  );
}
