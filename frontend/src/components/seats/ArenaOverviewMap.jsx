import { formatCurrency } from '../../utils/formatters';

export function ArenaOverviewMap({ sections = [], activeSection, onSelectSection }) {
  const ordered = [...sections].sort((a, b) => (a.tierOrder || 99) - (b.tierOrder || 99));

  const getSectionColor = (id, isActive) => {
    if (isActive) return 'fill-rose-500/30 stroke-rose-500';
    switch (id) {
      case 'VIP':
        return 'fill-emerald-500/15 stroke-emerald-500/60 hover:fill-emerald-500/25';
      case 'Premium':
        return 'fill-blue-500/15 stroke-blue-500/60 hover:fill-blue-500/25';
      case 'Gold':
        return 'fill-amber-500/15 stroke-amber-500/60 hover:fill-amber-500/25';
      default:
        return 'fill-zinc-500/15 stroke-zinc-400/60 hover:fill-zinc-500/25';
    }
  };

  return (
    <div className="rounded-2xl border border-zinc-200 dark:border-white/10 bg-white dark:bg-zinc-900/70 p-4">
      <div className="flex items-center justify-between mb-3">
        <div>
          <h3 className="text-xs font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
            Venue Sector Overview
          </h3>
          <p className="text-xs text-zinc-600 dark:text-zinc-400 mt-0.5">
            Click a tier to focus the seating map
          </p>
        </div>
        <button
          type="button"
          onClick={() => onSelectSection('all')}
          className={`rounded-lg px-2.5 py-1 text-xs font-medium transition-colors cursor-pointer ${
            activeSection === 'all'
              ? 'bg-rose-600 text-white'
              : 'bg-zinc-100 dark:bg-zinc-800 text-zinc-700 dark:text-zinc-300 hover:bg-zinc-200 dark:hover:bg-zinc-700'
          }`}
        >
          All Tiers
        </button>
      </div>

      {/* Architectural SVG Arena Bowl */}
      <svg
        viewBox="0 0 420 260"
        className="w-full h-auto max-h-56 select-none"
        role="img"
        aria-label="Concert venue seating sections diagram"
      >
        {/* Stage */}
        <rect
          x="120"
          y="12"
          width="180"
          height="26"
          rx="6"
          className="fill-zinc-900 dark:fill-zinc-800 stroke-rose-500/70"
          strokeWidth="1.5"
        />
        <rect
          x="192"
          y="38"
          width="36"
          height="16"
          rx="3"
          className="fill-zinc-900 dark:fill-zinc-800 stroke-rose-500/50"
          strokeWidth="1"
        />
        <text
          x="210"
          y="29"
          textAnchor="middle"
          className="fill-white text-[10px] font-bold tracking-[0.25em]"
        >
          STAGE
        </text>

        {/* General (Outer Bowl) */}
        {ordered[3] && (
          <g
            onClick={() => onSelectSection(ordered[3].id)}
            className="cursor-pointer transition-colors"
          >
            <path
              d="M 35 110 Q 210 285 385 110 L 352 96 Q 210 242 68 96 Z"
              className={getSectionColor(ordered[3].id, activeSection === ordered[3].id)}
              strokeWidth="1.5"
            />
            <text
              x="210"
              y="222"
              textAnchor="middle"
              className="fill-zinc-800 dark:fill-zinc-200 text-[10px] font-semibold"
            >
              {ordered[3].name} • {formatCurrency(ordered[3].price)}
            </text>
          </g>
        )}

        {/* Gold (Mid Bowl) */}
        {ordered[2] && (
          <g
            onClick={() => onSelectSection(ordered[2].id)}
            className="cursor-pointer transition-colors"
          >
            <path
              d="M 72 95 Q 210 232 348 95 L 314 82 Q 210 190 106 82 Z"
              className={getSectionColor(ordered[2].id, activeSection === ordered[2].id)}
              strokeWidth="1.5"
            />
            <text
              x="210"
              y="174"
              textAnchor="middle"
              className="fill-zinc-800 dark:fill-zinc-200 text-[10px] font-semibold"
            >
              {ordered[2].name} • {formatCurrency(ordered[2].price)}
            </text>
          </g>
        )}

        {/* Premium (Lower Bowl) */}
        {ordered[1] && (
          <g
            onClick={() => onSelectSection(ordered[1].id)}
            className="cursor-pointer transition-colors"
          >
            <path
              d="M 110 80 Q 210 180 310 80 L 278 68 Q 210 138 142 68 Z"
              className={getSectionColor(ordered[1].id, activeSection === ordered[1].id)}
              strokeWidth="1.5"
            />
            <text
              x="210"
              y="128"
              textAnchor="middle"
              className="fill-zinc-800 dark:fill-zinc-200 text-[10px] font-semibold"
            >
              {ordered[1].name} • {formatCurrency(ordered[1].price)}
            </text>
          </g>
        )}

        {/* VIP (Floor Pit) */}
        {ordered[0] && (
          <g
            onClick={() => onSelectSection(ordered[0].id)}
            className="cursor-pointer transition-colors"
          >
            <path
              d="M 146 66 Q 210 128 274 66 L 254 56 Q 210 92 166 56 Z"
              className={getSectionColor(ordered[0].id, activeSection === ordered[0].id)}
              strokeWidth="1.5"
            />
            <text
              x="210"
              y="84"
              textAnchor="middle"
              className="fill-zinc-900 dark:fill-white text-[9px] font-bold"
            >
              VIP • {formatCurrency(ordered[0].price)}
            </text>
          </g>
        )}
      </svg>

      {/* Section quick buttons with live available counts */}
      <div className="mt-3 grid grid-cols-2 gap-2">
        {ordered.map((sec) => {
          const active = activeSection === sec.id;
          return (
            <button
              key={sec.id}
              type="button"
              onClick={() => onSelectSection(sec.id)}
              className={`rounded-xl border px-3 py-2 text-left transition-colors cursor-pointer ${
                active
                  ? 'border-rose-500 bg-rose-500/10 text-zinc-950 dark:text-white'
                  : 'border-zinc-200 dark:border-white/8 bg-zinc-50 dark:bg-zinc-950/60 hover:border-zinc-300 dark:hover:border-white/20'
              }`}
            >
              <div className="flex items-center justify-between gap-1">
                <span className="text-xs font-semibold truncate">{sec.id}</span>
                <span className="font-mono text-xs font-bold text-rose-500">
                  {formatCurrency(sec.price)}
                </span>
              </div>
              <p className="text-[11px] text-zinc-500 dark:text-zinc-400 mt-0.5">
                {typeof sec.availableSeats === 'number'
                  ? `${sec.availableSeats.toLocaleString()} avail`
                  : `${(sec.rows * sec.seatsPerRow).toLocaleString()} seats`}
              </p>
            </button>
          );
        })}
      </div>
    </div>
  );
}
