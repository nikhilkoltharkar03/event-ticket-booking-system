import {
  AlertCircle,
  ArrowRight,
  Receipt,
  ShieldCheck,
  SlidersHorizontal,
  Ticket,
} from 'lucide-react';
import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';

const FEATURES = [
  {
    icon: ShieldCheck,
    title: 'Atomic Seat Locks',
    description: 'Transactional bookings guarantee available seats are never double-sold.',
  },
  {
    icon: Receipt,
    title: 'Locked Ticket Receipts',
    description: 'Confirmed bookings snapshot exact pricing and cancel cleanly before start time.',
  },
  {
    icon: SlidersHorizontal,
    title: 'Role-Based Studio',
    description: 'Separate user ticket workflows from Admin inventory and seat replenishment.',
  },
];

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
            <span>Box Office · Live Seat Inventory</span>
          </div>

          <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-[#18181B] leading-tight">
            Reserve seats for upcoming live events, without overbooking.
          </h1>

          <p className="max-w-xl text-sm sm:text-base leading-relaxed text-[#57534E]">
            Browse scheduled concerts, conferences, sports fixtures, and theatre performances with
            real-time seat inventory, locked price receipts, and instant cancellations before
            start time.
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
            {FEATURES.map(({ icon: Icon, title, description }) => (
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
          <div className="rounded-xl border border-[#E6E2D8] bg-white p-6 sm:p-7 space-y-5">
            <div className="flex items-start gap-3">
              <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-[#FED7AA] bg-[#FFF7ED] text-[#C2410C]">
                <Ticket size={20} strokeWidth={1.75} />
              </span>
              <div className="space-y-1">
                <h2 className="text-lg font-bold tracking-tight text-[#18181B]">
                  Instant Demo Access
                </h2>
                <p className="text-xs leading-relaxed text-[#57534E]">
                  Event listings stay JWT-protected. Enter in one click using a seeded evaluator
                  account.
                </p>
              </div>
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

            <div className="space-y-2.5">
              <button
                type="button"
                disabled={pendingRole !== null}
                onClick={() => handleDemoLogin('USER', 'user@eventhub.dev', 'User@123')}
                className="flex w-full items-center justify-between gap-2 rounded-lg border border-[#FED7AA] bg-[#FFF7ED] px-4 py-2.5 text-sm font-semibold text-[#C2410C] hover:bg-[#FFEDD5] disabled:opacity-50 transition-colors cursor-pointer"
              >
                <span className="whitespace-nowrap">
                  {pendingRole === 'USER' ? 'Signing in as Demo User...' : 'Enter as Demo User'}
                </span>
                <ArrowRight size={16} strokeWidth={1.75} className="shrink-0" />
              </button>

              <button
                type="button"
                disabled={pendingRole !== null}
                onClick={() => handleDemoLogin('ADMIN', 'admin@eventhub.dev', 'Admin@123')}
                className="flex w-full items-center justify-between gap-2 rounded-lg border border-[#E6E2D8] bg-[#FAF9F6] px-4 py-2.5 text-sm font-semibold text-[#18181B] hover:border-[#D4CFC3] hover:bg-[#F4F2EC] disabled:opacity-50 transition-colors cursor-pointer"
              >
                <span className="whitespace-nowrap">
                  {pendingRole === 'ADMIN' ? 'Signing in as Demo Admin...' : 'Enter as Demo Admin'}
                </span>
                <ArrowRight size={16} strokeWidth={1.75} className="shrink-0" />
              </button>
            </div>

            <div className="border-t border-[#E6E2D8] pt-4 space-y-1 font-mono text-xs text-[#78716C]">
              <p>User: user@eventhub.dev</p>
              <p>Admin: admin@eventhub.dev</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
