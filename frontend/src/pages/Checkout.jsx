import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useQueryClient } from '@tanstack/react-query';
import {
  AlertCircle,
  ArrowLeft,
  CreditCard,
  Lock,
  ShieldCheck,
  Smartphone,
  WifiOff,
} from 'lucide-react';
import { toast } from 'sonner';
import { bookingApi } from '../api/bookingApi';
import { useBooking } from '../context/BookingContext';
import { useAuth } from '../context/AuthContext';
import { useCountdown } from '../hooks/useCountdown';
import { PAYMENT_METHODS } from '../utils/constants';
import { formatCurrency, formatEventDate, formatEventTime } from '../utils/formatters';
import { HoldCountdown } from '../components/booking/HoldCountdown';
import { Button } from '../components/common/Button';
import { Badge } from '../components/common/Badge';
import { EmptyState } from '../components/common/EmptyState';

export function Checkout() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { activeHold, clearHold } = useBooking();
  const { demoMode } = useAuth();

  const [paymentMethod, setPaymentMethod] = useState(PAYMENT_METHODS[0].id);
  const [simulateFailure, setSimulateFailure] = useState(false);
  const [processing, setProcessing] = useState(false);
  const [checkoutError, setCheckoutError] = useState('');
  const [serverExpired, setServerExpired] = useState(false);
  const [isOffline, setIsOffline] = useState(
    typeof navigator !== 'undefined' ? !navigator.onLine : false
  );

  const { remainingMs, isExpired } = useCountdown(activeHold?.expiresAt);
  const effectivelyExpired = isExpired || serverExpired;

  useEffect(() => {
    const goOnline = () => setIsOffline(false);
    const goOffline = () => setIsOffline(true);
    window.addEventListener('online', goOnline);
    window.addEventListener('offline', goOffline);
    return () => {
      window.removeEventListener('online', goOnline);
      window.removeEventListener('offline', goOffline);
    };
  }, []);

  if (!activeHold) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-16">
        <EmptyState
          title="No active seat hold"
          description="Select seats on a concert arena map first to start your 5-minute reservation window."
          action={
            <Link to="/">
              <Button variant="primary">Browse Concerts</Button>
            </Link>
          }
        />
      </div>
    );
  }

  const seats = activeHold.seats || [];
  const totalAmount =
    typeof activeHold.totalAmount === 'number'
      ? activeHold.totalAmount
      : seats.reduce((sum, s) => sum + Number(s.price || 0), 0);

  const handlePayNow = async () => {
    if (processing) return;

    if (isOffline && !demoMode.active) {
      setCheckoutError(
        'You appear to be offline. Reconnect to the internet before confirming payment.'
      );
      toast.error('No internet connection. Payment was not submitted.');
      return;
    }

    setCheckoutError('');
    setProcessing(true);
    try {
      const result = await bookingApi.checkout({
        holdId: activeHold.holdId,
        paymentMethod,
        idempotencyKey: activeHold.idempotencyKey,
        simulateFailure,
      });

      const confirmedBooking = result.booking;
      await queryClient.invalidateQueries({ queryKey: ['my-bookings'] });
      await queryClient.invalidateQueries({ queryKey: ['event-seats', activeHold.eventId] });
      await queryClient.invalidateQueries({ queryKey: ['event', activeHold.eventId] });

      clearHold();
      toast.success('Booking confirmed! Generating your digital pass.');
      navigate(`/booking/success/${confirmedBooking.id || confirmedBooking.bookingReference}`, {
        replace: true,
        state: { booking: confirmedBooking },
      });
    } catch (err) {
      if (err?.status === 410 || err?.code === 'HOLD_EXPIRED') {
        setServerExpired(true);
      }
      setCheckoutError(err?.message || 'Payment could not be completed. Please try again.');
      toast.error(err?.message || 'Checkout failed.');
    } finally {
      setProcessing(false);
    }
  };

  return (
    <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6 lg:px-8 pb-20 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          to={`/events/${activeHold.eventId}/seats`}
          className="inline-flex items-center gap-1.5 text-xs font-medium text-zinc-500 dark:text-zinc-400 hover:text-zinc-950 dark:hover:text-white"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Seat Selection
        </Link>
        {(activeHold.isDemo || demoMode.active) && (
          <Badge tone="warning">Simulated Demo Checkout</Badge>
        )}
      </div>

      <HoldCountdown remainingMs={remainingMs} isExpired={effectivelyExpired} />

      {isOffline && (
        <div
          role="alert"
          className="flex items-center gap-3 rounded-2xl border border-red-500/40 bg-red-500/10 px-4 py-3 text-sm text-red-700 dark:text-red-300"
        >
          <WifiOff className="h-4 w-4 shrink-0" />
          <span>
            Internet connection lost. Live bookings cannot be confirmed while offline.
          </span>
        </div>
      )}

      {effectivelyExpired ? (
        <div className="rounded-2xl border border-red-500/30 bg-white dark:bg-zinc-900 p-8 text-center space-y-4">
          <AlertCircle className="mx-auto h-10 w-10 text-red-500" />
          <h1 className="font-display text-2xl font-bold text-zinc-950 dark:text-white">
            Your Seat Hold Has Expired
          </h1>
          <p className="mx-auto max-w-md text-sm text-zinc-600 dark:text-zinc-400">
            The 5-minute reservation window elapsed before payment confirmation. Released seats
            return to live availability.
          </p>
          <div className="pt-2">
            <Button
              variant="primary"
              size="lg"
              onClick={() => {
                const targetEvent = activeHold.eventId;
                clearHold();
                navigate(`/events/${targetEvent}/seats`);
              }}
            >
              Return to Seat Selection
            </Button>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 items-start">
          {/* Simulated Payment Controls */}
          <div className="lg:col-span-7 space-y-6">
            <section className="rounded-2xl border border-zinc-200 dark:border-white/10 bg-white dark:bg-zinc-900/80 p-6 space-y-5">
              <div>
                <h1 className="font-display text-xl font-bold text-zinc-950 dark:text-white">
                  Demo Checkout
                </h1>
                <p className="mt-1 text-xs text-zinc-500 dark:text-zinc-400">
                  Simulated payment gateway — no real card numbers or bank credentials are collected
                  or stored.
                </p>
              </div>

              <div className="space-y-3" role="radiogroup" aria-label="Demo payment methods">
                {PAYMENT_METHODS.map((method) => {
                  const selected = paymentMethod === method.id;
                  const Icon = method.id === 'demo_upi' ? Smartphone : CreditCard;
                  return (
                    <label
                      key={method.id}
                      className={`flex items-start gap-3.5 rounded-xl border p-4 cursor-pointer transition-colors ${
                        selected
                          ? 'border-rose-500 bg-rose-500/5'
                          : 'border-zinc-200 dark:border-white/10 hover:border-zinc-300 dark:hover:border-white/20'
                      }`}
                    >
                      <input
                        type="radio"
                        name="paymentMethod"
                        value={method.id}
                        checked={selected}
                        onChange={() => setPaymentMethod(method.id)}
                        className="mt-1 accent-rose-600"
                      />
                      <div className="flex-1">
                        <div className="flex items-center gap-2">
                          <Icon className="h-4 w-4 text-rose-500" />
                          <span className="text-sm font-semibold text-zinc-950 dark:text-white">
                            {method.label}
                          </span>
                        </div>
                        <p className="mt-0.5 text-xs text-zinc-500 dark:text-zinc-400">
                          {method.subtitle}
                        </p>
                      </div>
                    </label>
                  );
                })}
              </div>

              {/* Simulated sandbox preview panel */}
              <div className="rounded-xl border border-zinc-200 dark:border-white/10 bg-zinc-50 dark:bg-zinc-950/70 p-4 text-xs space-y-2">
                <div className="flex items-center justify-between text-zinc-600 dark:text-zinc-300">
                  <span className="font-medium">
                    {paymentMethod === 'demo_upi' ? 'Simulated UPI Handle' : 'Simulated Test Card'}
                  </span>
                  <span className="font-mono">
                    {paymentMethod === 'demo_upi' ? 'demo.fan@venuora-upi' : '•••• •••• •••• 4242'}
                  </span>
                </div>
                <div className="flex items-center justify-between text-zinc-500 dark:text-zinc-400">
                  <span>Idempotency Key</span>
                  <span className="font-mono truncate max-w-[200px]">
                    {activeHold.idempotencyKey}
                  </span>
                </div>
              </div>

              {(activeHold.isDemo || demoMode.active) && (
                <label className="flex items-center gap-2.5 text-xs text-zinc-600 dark:text-zinc-400 cursor-pointer pt-1">
                  <input
                    type="checkbox"
                    checked={simulateFailure}
                    onChange={(e) => setSimulateFailure(e.target.checked)}
                    className="h-4 w-4 rounded accent-rose-600"
                  />
                  Test payment failure handling (simulates a declined transaction)
                </label>
              )}

              {checkoutError && (
                <div
                  role="alert"
                  className="rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-xs text-red-700 dark:text-red-300"
                >
                  {checkoutError}
                </div>
              )}

              <Button
                variant="primary"
                size="lg"
                loading={processing}
                disabled={processing || effectivelyExpired}
                onClick={handlePayNow}
                className="w-full"
              >
                <Lock className="h-4 w-4" />
                {processing ? 'Confirming with Server...' : `Pay Now • ${formatCurrency(totalAmount)}`}
              </Button>

              <p className="flex items-center justify-center gap-1.5 text-[11px] text-zinc-500 dark:text-zinc-400">
                <ShieldCheck className="h-3.5 w-3.5 text-emerald-500" />
                Idempotent checkout protects against duplicate submissions.
              </p>
            </section>
          </div>

          {/* Order Summary */}
          <aside className="lg:col-span-5">
            <div className="rounded-2xl border border-zinc-200 dark:border-white/10 bg-white dark:bg-zinc-900/90 p-6 space-y-5">
              <div className="border-b border-zinc-100 dark:border-white/8 pb-4">
                <span className="text-[11px] font-semibold uppercase tracking-wider text-rose-500">
                  Order Summary
                </span>
                <h2 className="mt-1 font-display text-lg font-bold text-zinc-950 dark:text-white">
                  {activeHold.event?.title || 'Concert Event'}
                </h2>
                {activeHold.event && (
                  <p className="mt-1 text-xs text-zinc-500 dark:text-zinc-400">
                    {activeHold.event.venue}
                    {activeHold.event.city ? `, ${activeHold.event.city}` : ''} •{' '}
                    {formatEventDate(activeHold.event.date)} {formatEventTime(activeHold.event.date)}
                  </p>
                )}
              </div>

              <div className="space-y-2.5 max-h-64 overflow-y-auto pr-1">
                {seats.map((seat) => (
                  <div
                    key={seat.id}
                    className="flex items-center justify-between text-sm rounded-xl bg-zinc-50 dark:bg-zinc-950/60 px-3.5 py-2.5 border border-zinc-200/70 dark:border-white/8"
                  >
                    <div>
                      <p className="text-xs font-semibold text-zinc-950 dark:text-white">
                        {seat.sectionName || seat.section}
                      </p>
                      <p className="font-mono text-[11px] text-zinc-500 dark:text-zinc-400">
                        Row {seat.row} • Seat #{seat.seatNumber}
                      </p>
                    </div>
                    <span className="font-mono text-xs font-bold text-zinc-950 dark:text-white">
                      {formatCurrency(seat.price)}
                    </span>
                  </div>
                ))}
              </div>

              <div className="border-t border-zinc-100 dark:border-white/8 pt-4 space-y-2">
                <div className="flex justify-between text-xs text-zinc-500 dark:text-zinc-400">
                  <span>Tickets ({seats.length})</span>
                  <span className="font-mono">{formatCurrency(totalAmount)}</span>
                </div>
                <div className="flex justify-between text-xs text-zinc-500 dark:text-zinc-400">
                  <span>Platform Fee</span>
                  <span className="font-mono text-emerald-500">Included</span>
                </div>
                <div className="flex justify-between items-baseline pt-2 border-t border-zinc-100 dark:border-white/8">
                  <span className="text-sm font-semibold text-zinc-950 dark:text-white">Total</span>
                  <span className="font-mono text-2xl font-bold text-zinc-950 dark:text-white">
                    {formatCurrency(totalAmount)}
                  </span>
                </div>
              </div>
            </div>
          </aside>
        </div>
      )}
    </div>
  );
}
