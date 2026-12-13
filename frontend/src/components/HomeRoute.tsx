import { useAuth } from '../context/AuthContext';
import { EventsDashboardPage } from '../pages/EventsDashboardPage';
import { LandingPage } from '../pages/LandingPage';

export function HomeRoute() {
  const { isAuthenticated, isLoading } = useAuth();

  if (isLoading) {
    return (
      <div className="mx-auto max-w-6xl px-4 py-12 text-sm text-[#57534E]">
        Checking session...
      </div>
    );
  }

  return isAuthenticated ? <EventsDashboardPage /> : <LandingPage />;
}
