import {
  AlertCircle,
  ArrowRight,
  Calendar,
  Clock,
  MapPin,
  RotateCcw,
  Ticket,
} from 'lucide-react';
import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';

const HIGHLIGHTS = [
  {
    icon: Clock,
    title: 'Real-Time Seat Availability',
    description: 'See exact seats remaining before you book, with instant confirmation.',
  },
  {
    icon: RotateCcw,
    title: 'Flexible Cancellations',
    description: 'Plans changed? Cancel any upcoming booking anytime before start time.',
  },
  {
    icon: Ticket,
    title: 'Digital Ticket Wallet',
    description: 'View seat counts, venue details, and confirmed totals in one place.',
  },
];

const CATEGORIES = ['Concerts', 'Conferences', 'Sports', 'Theatre'];

export function LandingPage() {
  const { login } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [pendingRole, setPendingRole] = useState<'USER' | 'ADMIN' | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleDemoLogin = async (role: 'USER' | 'ADMIN', email: string, password: string) => {
    setError(null);
    setPendingRole(role);
    try {
      const user = await login({ email, password });
      showToast(`Welcome back, ${user.name}`);
      navigate('/');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to sign in');
    } finally {
      setPendingRole(null);
    }
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 sm:py-20">
      <div className="grid gap-10 lg:grid-cols-12 lg:items-center">
        <div className="lg:col-span-7 space-y-6">
          <div className="inline-flex items-center gap-2 rounded-lg border border-[#E6E2D8] bg-white px-3 py-1 font-mono text-xs text-[#57534E]">
            <span className="h-1.5 w-1.5 rounded-full bg-[#C2410C]" aria-hidden="true" />
            <span>Concerts · Conferences · Sports · Theatre</span>
          </div>

          <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-[#18181B] leading-tight">
            Find your seat at the next live event.
          </h1>

          <p className="max-w-xl text-sm sm:text-base leading-relaxed text-[#57534E]">
            Discover upcoming shows, check live seat availability, and keep every confirmed pass
            ready in one place.
          </p>

          <div className="flex flex-wrap items-center gap-3 pt-1">
            <Link
              to="/login"
              className="inline-flex items-center gap-2 whitespace-nowrap rounded-lg bg-[#18181B] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#27272A] transition-colors"
            >
              <span>Sign In</span>
              <ArrowRight size={16} strokeWidth={1.75} />
            </Link>
            <Link
              to="/register"
              className="inline-flex items-center whitespace-nowrap rounded-lg border border-[#E6E2D8] bg-white px-5 py-2.5 text-sm font-semibold text-[#18181B] hover:border-[#D4CFC3] hover:bg-[#F4F2EC] transition-colors"
            >
              Create Account
            </Link>
          </div>

          <div className="grid gap-4 border-t border-[#E6E2D8] pt-6 sm:grid-cols-3">
            {HIGHLIGHTS.map(({ icon: Icon, title, description }) => (
              <div key={title} className="space-y-1.5">
                <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#18181B]">
                  <Icon size={15} strokeWidth={1.75} className="text-[#C2410C] shrink-0" />
                  <span>{title}</span>
                </div>
                <p className="text-xs leading-relaxed text-[#57534E]">{description}</p>
              </div>
            ))}
          </div>
        </div>

        <div className="lg:col-span-5">
          <div className="overflow-hidden rounded-xl border border-[#E6E2D8] bg-white">
            <div className="p-6 space-y-5">
              <div className="flex items-center justify-between">
                <span className="font-mono text-xs uppercase tracking-wider text-[#78716C]">
                  Box Office Preview
                </span>
                <span className="font-mono text-xs text-[#78716C]">4 Categories</span>
              </div>

              <div className="flex flex-wrap gap-1.5">
                {CATEGORIES.map((category) => (
                  <span
                    key={category}
                    className="rounded-md border border-[#E6E2D8] bg-[#FAF9F6] px-2.5 py-1 text-xs font-medium text-[#57534E]"
                  >
                    {category}
                  </span>
                ))}
              </div>

              <div className="rounded-lg border border-[#E6E2D8] bg-[#FAF9F6] p-4 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="rounded border border-[#FED7AA] bg-[#FFF7ED] px-2 py-0.5 text-xs font-medium text-[#C2410C]">
                    Concert
                  </span>
                  <span className="rounded bg-[#DCFCE7] px-2 py-0.5 font-mono text-xs font-medium text-[#166534]">
                    14 seats left
                  </span>
                </div>

                <h2 className="text-base font-bold tracking-tight text-[#18181B]">
                  Symphony Night at the Grand Hall
                </h2>

                <div className="space-y-1.5 text-xs text-[#57534E]">
                  <div className="flex items-center gap-2">
                    <MapPin size={14} strokeWidth={1.75} className="text-[#78716C] shrink-0" />
                    <span>Civic Auditorium · Main Stage</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Calendar size={14} strokeWidth={1.75} className="text-[#78716C] shrink-0" />
                    <span>Friday · 7:30 PM</span>
                  </div>
                </div>

                <div className="flex items-center justify-between border-t border-dashed border-[#D4CFC3] pt-3">
                  <span className="text-xs text-[#57534E]">2 Seats · Instant Confirmation</span>
                  <span className="font-mono text-sm font-bold text-[#18181B] tabular-nums">
                    $58.00
                  </span>
                </div>
              </div>
            </div>

            <div className="border-t border-[#E6E2D8] bg-[#FAF9F6]/70 px-6 py-4 space-y-3">
              <p className="text-xs text-[#57534E]">
                Want to explore right away? Jump in with a preview account:
              </p>

              {error && (
                <div
                  role="alert"
                  className="flex items-center gap-2 rounded-lg border border-[#FECACA] bg-[#FEF2F2] px-3 py-2 text-xs font-medium text-[#991B1B]"
                >
                  <AlertCircle size={15} strokeWidth={1.75} className="shrink-0" />
                  <span>{error}</span>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <button
                  type="button"
                  disabled={pendingRole !== null}
                  onClick={() => handleDemoLogin('USER', 'user@eventhub.dev', 'User@123')}
                  className="inline-flex items-center justify-center whitespace-nowrap rounded-lg border border-[#FED7AA] bg-[#FFF7ED] px-3 py-2 text-xs font-semibold text-[#C2410C] hover:bg-[#FFEDD5] disabled:opacity-50 transition-colors cursor-pointer"
                >
                  {pendingRole === 'USER' ? 'Signing in...' : 'Demo User'}
                </button>
                <button
                  type="button"
                  disabled={pendingRole !== null}
                  onClick={() => handleDemoLogin('ADMIN', 'admin@eventhub.dev', 'Admin@123')}
                  className="inline-flex items-center justify-center whitespace-nowrap rounded-lg border border-[#E6E2D8] bg-white px-3 py-2 text-xs font-semibold text-[#18181B] hover:border-[#D4CFC3] hover:bg-[#F4F2EC] disabled:opacity-50 transition-colors cursor-pointer"
                >
                  {pendingRole === 'ADMIN' ? 'Signing in...' : 'Demo Admin'}
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
