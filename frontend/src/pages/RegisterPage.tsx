import { AlertCircle, Ticket } from 'lucide-react';
import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';

export function RegisterPage() {
  const { register } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (name.trim().length === 0) {
      setError('Full name is required');
      return;
    }
    if (password.length < 6) {
      setError('Password must be at least 6 characters');
      return;
    }

    setSubmitting(true);
    try {
      const user = await register({
        name: name.trim(),
        email,
        password,
      });
      showToast(`Account created for ${user.name}`);
      navigate('/');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to register');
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
          <h1 className="text-2xl font-bold tracking-tight text-[#18181B]">Create your account</h1>
          <p className="text-sm text-[#57534E]">
            Join EventHub to discover upcoming shows and manage your tickets.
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
            <label htmlFor="reg-name" className="block text-xs font-medium text-[#57534E] mb-1">
              Full Name
            </label>
            <input
              id="reg-name"
              type="text"
              required
              placeholder="Nikhil Koltharkar"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full rounded-lg border border-[#E6E2D8] bg-[#F4F2EC]/60 px-3 py-2 text-sm text-[#18181B] placeholder:text-[#78716C] focus:border-[#C2410C] focus:bg-white focus:outline-none"
            />
          </div>

          <div>
            <label htmlFor="reg-email" className="block text-xs font-medium text-[#57534E] mb-1">
              Email Address
            </label>
            <input
              id="reg-email"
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
              htmlFor="reg-password"
              className="block text-xs font-medium text-[#57534E] mb-1"
            >
              Password
            </label>
            <input
              id="reg-password"
              type="password"
              required
              autoComplete="new-password"
              placeholder="Minimum 6 characters"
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
            {submitting ? 'Creating Account...' : 'Create Account'}
          </button>
        </form>

        <p className="text-center text-xs text-[#57534E]">
          Already have an account?{' '}
          <Link to="/login" className="font-semibold text-[#C2410C] hover:underline">
            Sign in
          </Link>
        </p>
      </div>
    </div>
  );
}
