import { AlertCircle, Ticket } from 'lucide-react';
import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';

export function LoginPage() {
  const { login } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const user = await login({ email, password });
      showToast(`Welcome back, ${user.name}`);
      navigate('/');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to sign in');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto flex min-h-[calc(100vh-4rem)] max-w-md items-center px-4 py-10">
      <div className="w-full rounded-xl border border-[#E6E2D8] bg-white p-6 sm:p-8 space-y-6">
        <div className="space-y-2">
          <div className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-[#FED7AA] bg-[#FFF7ED] text-[#C2410C]">
            <Ticket size={20} strokeWidth={1.75} />
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-[#18181B]">Sign in to EventHub</h1>
          <p className="text-sm text-[#57534E]">
            Access upcoming events, manage your bookings, and reserve seats.
          </p>
        </div>

        {error && (
          <div
            role="alert"
            className="flex items-center gap-2 rounded-lg border border-[#FECACA] bg-[#FEF2F2] px-3 py-2.5 text-xs sm:text-sm font-medium text-[#991B1B]"
          >
            <AlertCircle size={16} strokeWidth={1.75} className="shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label htmlFor="login-email" className="block text-xs font-medium text-[#57534E] mb-1">
              Email Address
            </label>
            <input
              id="login-email"
              type="email"
              required
              autoComplete="email"
              placeholder="you@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full rounded-lg border border-[#E6E2D8] bg-[#F4F2EC]/60 px-3 py-2 text-sm text-[#18181B] placeholder:text-[#78716C] focus:border-[#C2410C] focus:bg-white focus:outline-none"
            />
          </div>

          <div>
            <label
              htmlFor="login-password"
              className="block text-xs font-medium text-[#57534E] mb-1"
            >
              Password
            </label>
            <input
              id="login-password"
              type="password"
              required
              autoComplete="current-password"
              placeholder="••••••••"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full rounded-lg border border-[#E6E2D8] bg-[#F4F2EC]/60 px-3 py-2 text-sm text-[#18181B] placeholder:text-[#78716C] focus:border-[#C2410C] focus:bg-white focus:outline-none"
            />
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full rounded-lg bg-[#18181B] py-2.5 text-sm font-semibold text-white hover:bg-[#27272A] disabled:opacity-50 transition-colors cursor-pointer"
          >
            {submitting ? 'Signing in...' : 'Sign In'}
          </button>
        </form>

        <div className="border-t border-[#E6E2D8] pt-4 space-y-2.5">
          <p className="text-xs text-[#78716C]">Quick-fill seeded evaluator accounts:</p>
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => {
                setEmail('user@eventhub.dev');
                setPassword('User@123');
              }}
              className="rounded-lg border border-[#E6E2D8] bg-[#FAF9F6] px-3 py-1.5 text-xs font-medium text-[#18181B] hover:border-[#D4CFC3] cursor-pointer"
            >
              Demo User
            </button>
            <button
              type="button"
              onClick={() => {
                setEmail('admin@eventhub.dev');
                setPassword('Admin@123');
              }}
              className="rounded-lg border border-[#E6E2D8] bg-[#FAF9F6] px-3 py-1.5 text-xs font-medium text-[#18181B] hover:border-[#D4CFC3] cursor-pointer"
            >
              Demo Admin
            </button>
          </div>
        </div>

        <p className="text-center text-xs text-[#57534E]">
          New to EventHub?{' '}
          <Link to="/register" className="font-semibold text-[#C2410C] hover:underline">
            Create an account
          </Link>
        </p>
      </div>
    </div>
  );
}
