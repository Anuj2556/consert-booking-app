import { Link } from 'react-router-dom';
import { Disc3, ShieldCheck, Ticket, Zap } from 'lucide-react';

export function Footer() {
  return (
    <footer className="no-print border-t border-zinc-200 dark:border-white/8 bg-zinc-50 dark:bg-zinc-950 text-zinc-600 dark:text-zinc-400">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-10 md:grid-cols-4">
          <div className="md:col-span-2 space-y-4">
            <Link to="/" className="inline-flex items-center gap-2.5">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-rose-600 text-white">
                <Disc3 className="h-5 w-5" />
              </div>
              <span className="font-display text-lg font-extrabold tracking-tight text-zinc-950 dark:text-white">
                Venuora
              </span>
            </Link>
            <p className="max-w-md text-sm leading-relaxed">
              Precision concert and stadium seat reservation. Built for live-arena scale with
              real-time seat locks, interactive venue maps, and verified digital passes.
            </p>
            <div className="flex flex-wrap gap-4 pt-1 text-xs text-zinc-500 dark:text-zinc-400">
              <span className="inline-flex items-center gap-1.5">
                <ShieldCheck className="h-4 w-4 text-emerald-500" />
                5-Minute Verified Seat Holds
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Zap className="h-4 w-4 text-rose-500" />
                Live Socket Availability
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Ticket className="h-4 w-4 text-blue-500" />
                Instant Digital Passes
              </span>
            </div>
          </div>

          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wider text-zinc-900 dark:text-zinc-100">
              Explore
            </h3>
            <ul className="mt-4 space-y-2.5 text-sm">
              <li>
                <Link to="/" className="hover:text-zinc-950 dark:hover:text-white transition-colors">
                  All Concerts
                </Link>
              </li>
              <li>
                <Link
                  to="/events/evt-aurora-2026/seats"
                  className="hover:text-zinc-950 dark:hover:text-white transition-colors"
                >
                  50k-Seat Stadium Demo
                </Link>
              </li>
              <li>
                <Link
                  to="/my-bookings"
                  className="hover:text-zinc-950 dark:hover:text-white transition-colors"
                >
                  My Bookings
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wider text-zinc-900 dark:text-zinc-100">
              Platform
            </h3>
            <ul className="mt-4 space-y-2.5 text-sm">
              <li>
                <Link
                  to="/login"
                  className="hover:text-zinc-950 dark:hover:text-white transition-colors"
                >
                  Sign In
                </Link>
              </li>
              <li>
                <Link
                  to="/register"
                  className="hover:text-zinc-950 dark:hover:text-white transition-colors"
                >
                  Create Account
                </Link>
              </li>
              <li>
                <Link
                  to="/admin/dashboard"
                  className="hover:text-zinc-950 dark:hover:text-white transition-colors"
                >
                  Organizer Console
                </Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-10 flex flex-col sm:flex-row items-center justify-between gap-4 border-t border-zinc-200 dark:border-white/8 pt-6 text-xs text-zinc-500">
          <p>© {new Date().getFullYear()} Venuora Live Ticketing. All rights reserved.</p>
          <p>Simulated demo payments do not process real currency or store card numbers.</p>
        </div>
      </div>
    </footer>
  );
}
