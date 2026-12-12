import { LogOut, Ticket } from 'lucide-react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export function Navbar() {
  const { user, isAuthenticated, isAdmin, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const navLinkClass = ({ isActive }: { isActive: boolean }) =>
    `px-3 py-1.5 rounded-lg text-sm font-medium transition-colors ${
      isActive
        ? 'bg-[#F4F2EC] text-[#18181B] font-semibold'
        : 'text-[#57534E] hover:text-[#18181B]'
    }`;

  return (
    <header className="sticky top-0 z-30 h-16 border-b border-[#E6E2D8] bg-[#FAF9F6]/90 backdrop-blur-sm">
      <div className="mx-auto flex h-full max-w-6xl items-center justify-between gap-4 px-4 sm:px-6">
        <div className="flex items-center gap-6">
          <Link to="/" className="flex items-center gap-2 text-[#18181B]">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#FFF7ED] text-[#C2410C] border border-[#FED7AA]">
              <Ticket size={18} strokeWidth={1.75} />
            </span>
            <span className="text-base font-bold tracking-tight">EventHub</span>
          </Link>

          {isAuthenticated && (
            <nav aria-label="Main navigation" className="flex items-center gap-1">
              <NavLink to="/" end className={navLinkClass}>
                Events
              </NavLink>
              <NavLink to="/bookings" className={navLinkClass}>
                My Bookings
              </NavLink>
              {isAdmin && (
                <NavLink to="/admin" className={navLinkClass}>
                  Admin
                </NavLink>
              )}
            </nav>
          )}
        </div>

        <div className="flex items-center gap-3">
          {isAuthenticated && user ? (
            <>
              <div className="hidden sm:flex items-center gap-2 rounded-lg border border-[#E6E2D8] bg-white px-2.5 py-1 text-xs">
                <span className="font-medium text-[#18181B]">{user.name}</span>
                <span className="rounded bg-[#F4F2EC] px-1.5 py-0.5 font-mono text-xs text-[#57534E]">
                  {user.role}
                </span>
              </div>
              <button
                type="button"
                onClick={handleLogout}
                className="inline-flex items-center gap-1.5 rounded-lg border border-[#E6E2D8] bg-white px-3 py-1.5 text-xs sm:text-sm font-medium text-[#18181B] hover:border-[#D4CFC3] hover:bg-[#F4F2EC] transition-colors cursor-pointer"
              >
                <LogOut size={15} strokeWidth={1.75} />
                <span>Sign Out</span>
              </button>
            </>
          ) : (
            <div className="flex items-center gap-2">
              <Link
                to="/login"
                className="rounded-lg px-3 py-1.5 text-sm font-medium text-[#57534E] hover:text-[#18181B]"
              >
                Sign In
              </Link>
              <Link
                to="/register"
                className="rounded-lg bg-[#18181B] px-3.5 py-1.5 text-sm font-medium text-white hover:bg-[#27272A] transition-colors"
              >
                Register
              </Link>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
