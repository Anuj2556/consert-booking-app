import { useAuth } from '../../context/AuthContext';
import { DemoModeBanner } from '../common/DemoModeBanner';
import { Footer } from './Footer';
import { Navbar } from './Navbar';
import { toast } from 'sonner';

export function MainLayout({ children }) {
  const { demoMode, tryReconnectLive } = useAuth();

  const handleTryLive = async () => {
    const ok = await tryReconnectLive();
    if (ok) {
      toast.success('Reconnected to live backend API.');
    } else {
      toast.info('Live backend API is not reachable. Continuing in Demo Mode.');
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-zinc-50 dark:bg-zinc-950 text-zinc-950 dark:text-zinc-100">
      <DemoModeBanner
        isDemoMode={demoMode.active}
        reason={demoMode.reason}
        onTryLive={handleTryLive}
      />
      <Navbar />
      <main className="flex-1">{children}</main>
      <Footer />
    </div>
  );
}
