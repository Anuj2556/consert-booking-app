import { Link } from 'react-router-dom';
import { Disc3 } from 'lucide-react';
import { Button } from '../components/common/Button';

export function NotFound() {
  return (
    <div className="mx-auto max-w-lg px-4 py-24 text-center space-y-4">
      <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-rose-500/10 text-rose-500">
        <Disc3 className="h-7 w-7" />
      </div>
      <h1 className="font-display text-3xl font-bold text-zinc-950 dark:text-white">
        Page not found
      </h1>
      <p className="text-sm text-zinc-600 dark:text-zinc-400">
        The concert page or ticket link you followed does not exist.
      </p>
      <div className="pt-2">
        <Link to="/">
          <Button variant="primary">Return Home</Button>
        </Link>
      </div>
    </div>
  );
}
