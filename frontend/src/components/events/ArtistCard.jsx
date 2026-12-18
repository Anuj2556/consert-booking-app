import { useState } from 'react';
import { Disc3 } from 'lucide-react';

export function ArtistCard({ artist, onSelect }) {
  const [imgError, setImgError] = useState(false);

  return (
    <button
      type="button"
      onClick={() => onSelect?.(artist)}
      className="group flex items-center gap-4 rounded-2xl border border-zinc-200 dark:border-white/10 bg-white dark:bg-zinc-900/60 p-3.5 text-left transition-all hover:border-zinc-300 dark:hover:border-white/20 hover:bg-zinc-50 dark:hover:bg-zinc-900 cursor-pointer"
    >
      <div className="h-16 w-16 shrink-0 overflow-hidden rounded-xl bg-zinc-800">
        {!imgError && artist.image ? (
          <img
            src={artist.image}
            alt={artist.name}
            onError={() => setImgError(true)}
            loading="lazy"
            className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center text-zinc-400">
            <Disc3 className="h-6 w-6" />
          </div>
        )}
      </div>

      <div className="min-w-0 flex-1">
        <h4 className="font-display text-sm font-bold text-zinc-950 dark:text-white truncate group-hover:text-rose-500 transition-colors">
          {artist.name}
        </h4>
        <p className="text-xs text-zinc-500 dark:text-zinc-400 truncate mt-0.5">{artist.genre}</p>
        <div className="mt-1.5 flex items-center gap-3 text-[11px] text-zinc-500 dark:text-zinc-400">
          <span>{artist.monthlyListeners} listeners</span>
          <span>•</span>
          <span className="text-rose-500 font-medium">{artist.upcomingShows} shows</span>
        </div>
      </div>
    </button>
  );
}
