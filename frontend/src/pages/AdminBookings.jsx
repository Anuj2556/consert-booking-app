import { useQuery } from '@tanstack/react-query';
import { Receipt } from 'lucide-react';
import { adminApi } from '../api/adminApi';
import { formatCurrency, formatEventDate } from '../utils/formatters';
import { AdminNav } from '../components/layout/AdminNav';
import { Badge } from '../components/common/Badge';
import { Skeleton } from '../components/common/Skeleton';
import { EmptyState } from '../components/common/EmptyState';

export function AdminBookings() {
  const { data, isLoading } = useQuery({
    queryKey: ['admin-bookings'],
    queryFn: () => adminApi.getRecentBookings(),
  });

  const bookings = data?.bookings || [];

  return (
    <div className="pb-20">
      <AdminNav />

      <div className="mx-auto max-w-7xl px-4 pt-8 sm:px-6 lg:px-8 space-y-6">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-lg font-bold text-zinc-950 dark:text-white">
            All Platform Bookings ({bookings.length})
          </h2>
        </div>

        {isLoading ? (
          <Skeleton className="h-64" />
        ) : bookings.length === 0 ? (
          <EmptyState
            icon={Receipt}
            title="No bookings found"
            description="Completed ticket purchases will appear here in real time."
          />
        ) : (
          <div className="overflow-hidden rounded-2xl border border-zinc-200 dark:border-white/10 bg-white dark:bg-zinc-900/75">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-zinc-200 dark:border-white/10 text-xs uppercase text-zinc-500 dark:text-zinc-400">
                    <th className="py-3.5 px-4">Reference</th>
                    <th className="py-3.5 px-4">Concert</th>
                    <th className="py-3.5 px-4">Fan</th>
                    <th className="py-3.5 px-4">Seats</th>
                    <th className="py-3.5 px-4">Status</th>
                    <th className="py-3.5 px-4 text-right">Amount</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-100 dark:divide-white/5">
                  {bookings.map((b) => (
                    <tr key={b.id || b.bookingReference}>
                      <td className="py-3.5 px-4 font-mono text-xs font-bold text-rose-500">
                        {b.bookingReference || b.id}
                      </td>
                      <td className="py-3.5 px-4">
                        <p className="font-semibold text-zinc-950 dark:text-white">
                          {b.eventTitle}
                        </p>
                        <p className="text-xs text-zinc-500">{formatEventDate(b.eventDate)}</p>
                      </td>
                      <td className="py-3.5 px-4 text-xs text-zinc-600 dark:text-zinc-300">
                        {b.userName || b.userEmail || 'Guest'}
                      </td>
                      <td className="py-3.5 px-4 font-mono text-xs">
                        {(b.seats || []).map((s) => `${s.section} ${s.row}#${s.seatNumber}`).join(', ')}
                      </td>
                      <td className="py-3.5 px-4">
                        <Badge tone="success">{b.status || 'confirmed'}</Badge>
                      </td>
                      <td className="py-3.5 px-4 text-right font-mono font-bold text-zinc-950 dark:text-white">
                        {formatCurrency(b.totalAmount)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
