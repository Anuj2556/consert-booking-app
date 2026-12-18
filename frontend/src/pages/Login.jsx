import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Disc3, Eye, EyeOff, Lock, Mail } from 'lucide-react';
import { toast } from 'sonner';
import { useAuth } from '../context/AuthContext';
import { Button } from '../components/common/Button';
import { Badge } from '../components/common/Badge';

export function Login() {
  const { login, demoMode } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const redirectTo = location.state?.from?.pathname || '/';

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [rememberMe, setRememberMe] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const validate = () => {
    if (!email.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      return 'Please enter a valid email address.';
    }
    if (!password || password.length < 6) {
      return 'Password must be at least 6 characters.';
    }
    return '';
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const validationError = validate();
    if (validationError) {
      setErrorMsg(validationError);
      return;
    }

    setErrorMsg('');
    setSubmitting(true);
    try {
      const res = await login({ email: email.trim(), password, rememberMe });
      toast.success(`Welcome back, ${res.user?.fullName || res.user?.email || 'Guest'}!`);
      navigate(redirectTo, { replace: true });
    } catch (err) {
      setErrorMsg(err?.message || 'Invalid credentials. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  const fillDemoAccount = (role) => {
    if (role === 'admin') {
      setEmail('admin@venuora.demo');
      setPassword('demo1234');
    } else {
      setEmail('fan@venuora.demo');
      setPassword('demo1234');
    }
    setErrorMsg('');
  };

  return (
    <div className="mx-auto flex min-h-[calc(100vh-10rem)] max-w-md items-center px-4 py-12">
      <div className="w-full rounded-2xl border border-zinc-200 dark:border-white/10 bg-white dark:bg-zinc-900/80 p-7 shadow-xl shadow-black/5 dark:shadow-black/40">
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-rose-600 text-white">
            <Disc3 className="h-5 w-5" />
          </div>
          <div>
            <h1 className="font-display text-xl font-bold text-zinc-950 dark:text-white">
              Sign in to Venuora
            </h1>
            <p className="text-xs text-zinc-500 dark:text-zinc-400">
              Reserve seats and manage your digital passes
            </p>
          </div>
        </div>

        {demoMode.active && (
          <div className="mt-5 rounded-xl border border-amber-500/30 bg-amber-500/10 p-3.5 text-xs text-amber-900 dark:text-amber-200 space-y-2">
            <div className="flex items-center justify-between">
              <Badge tone="warning">Demo Credentials</Badge>
              <span className="text-[11px] opacity-80">Simulated Auth</span>
            </div>
            <div className="flex flex-wrap gap-2 pt-1">
              <button
                type="button"
                onClick={() => fillDemoAccount('fan')}
                className="rounded-lg border border-amber-500/40 bg-amber-500/15 px-2.5 py-1 font-medium hover:bg-amber-500/25 cursor-pointer"
              >
                Use Fan Demo
              </button>
              <button
                type="button"
                onClick={() => fillDemoAccount('admin')}
                className="rounded-lg border border-amber-500/40 bg-amber-500/15 px-2.5 py-1 font-medium hover:bg-amber-500/25 cursor-pointer"
              >
                Use Admin Demo
              </button>
            </div>
          </div>
        )}

        {errorMsg && (
          <div
            role="alert"
            className="mt-5 rounded-xl border border-red-500/30 bg-red-500/10 px-3.5 py-2.5 text-xs text-red-700 dark:text-red-300"
          >
            {errorMsg}
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-6 space-y-4" noValidate>
          <div>
            <label
              htmlFor="login-email"
              className="block text-xs font-medium text-zinc-700 dark:text-zinc-300 mb-1.5"
            >
              Email address
            </label>
            <div className="relative">
              <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400" />
              <input
                id="login-email"
                type="email"
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="h-11 w-full rounded-xl border border-zinc-200 dark:border-white/10 bg-zinc-50 dark:bg-zinc-950 pl-10 pr-3.5 text-sm text-zinc-950 dark:text-white focus:border-rose-500 focus:outline-none focus:ring-2 focus:ring-rose-500/20"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="login-password"
              className="block text-xs font-medium text-zinc-700 dark:text-zinc-300 mb-1.5"
            >
              Password
            </label>
            <div className="relative">
              <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400" />
              <input
                id="login-password"
                type={showPassword ? 'text' : 'password'}
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter your password"
                className="h-11 w-full rounded-xl border border-zinc-200 dark:border-white/10 bg-zinc-50 dark:bg-zinc-950 pl-10 pr-10 text-sm text-zinc-950 dark:text-white focus:border-rose-500 focus:outline-none focus:ring-2 focus:ring-rose-500/20"
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-zinc-400 hover:text-zinc-600 dark:hover:text-zinc-200 cursor-pointer"
                aria-label={showPassword ? 'Hide password' : 'Show password'}
              >
                {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
          </div>

          <div className="flex items-center justify-between pt-1">
            <label className="inline-flex items-center gap-2 text-xs text-zinc-600 dark:text-zinc-400 cursor-pointer">
              <input
                type="checkbox"
                checked={rememberMe}
                onChange={(e) => setRememberMe(e.target.checked)}
                className="h-4 w-4 rounded border-zinc-300 dark:border-zinc-700 accent-rose-600"
              />
              Keep me signed in (cookie session)
            </label>
          </div>

          <Button type="submit" variant="primary" size="lg" loading={submitting} className="w-full">
            Sign In
          </Button>
        </form>

        <p className="mt-6 text-center text-xs text-zinc-500 dark:text-zinc-400">
          New to Venuora?{' '}
          <Link to="/register" className="font-semibold text-rose-500 hover:text-rose-400">
            Create an account
          </Link>
        </p>
      </div>
    </div>
  );
}
