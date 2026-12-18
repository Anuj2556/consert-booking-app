import { NavLink } from 'react-router-dom';
import { CalendarPlus, LayoutDashboard, ListMusic, Receipt } from 'lucide-react';

const LINKS = [
  { to: '/admin/dashboard', label: 'Overview', icon: LayoutDashboard },
  { to: '/admin/events', label: 'Events', icon: ListMusic },
  { to: '/admin/events/create', label: 'Create Event', icon: CalendarPlus },
  { to: '/admin/bookings', label: 'Bookings', icon: Receipt },
];

export function AdminNav() {
  return (
    <div className="border-b border-zinc-200 dark:border-white/8 bg-white dark:bg-zinc-950">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-center justify-between gap-4 py-4">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-widest text-rose-500">
              Organizer Console
            </p>
            <h1 className="font-display text-xl font-bold text-zinc-950 dark:text-white">
              Event &amp; Arena Management
            </h1>
          </div>

          <nav className="flex items-center gap-1.5 overflow-x-auto" aria-label="Admin navigation">
            {LINKS.map(({ to, label, icon: Icon }) => (
              <NavLink
                key={to}
                to={to}
                className={({ isActive }) =>
                  `inline-flex items-center gap-2 rounded-xl px-3.5 py-2 text-xs font-semibold transition-colors whitespace-nowrap ${
                    isActive
                      ? 'bg-rose-600 text-white'
                      : 'text-zinc-600 dark:text-zinc-400 hover:bg-zinc-100 dark:hover:bg-zinc-900 hover:text-zinc-950 dark:hover:text-white'
                  }`
                }
              >
                <Icon className="h-3.5 w-3.5" />
                {label}
              </NavLink>
            ))}
          </nav>
        </div>
      </div>
    </div>
  );
}
