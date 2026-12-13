import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { eventsApi } from '../src/api/events.api';
import { HomeRoute } from '../src/components/HomeRoute';
import { AuthContext, AuthContextValue } from '../src/context/AuthContext';
import { ToastProvider } from '../src/context/ToastContext';
import { LandingPage } from '../src/pages/LandingPage';

vi.mock('../src/api/events.api', () => ({
  eventsApi: {
    list: vi.fn(),
    search: vi.fn(),
  },
}));

function makeAuthValue(overrides: Partial<AuthContextValue> = {}): AuthContextValue {
  return {
    user: null,
    token: null,
    isAuthenticated: false,
    isAdmin: false,
    isLoading: false,
    login: vi.fn(),
    register: vi.fn(),
    logout: vi.fn(),
    ...overrides,
  };
}

describe('LandingPage & HomeRoute (RTL)', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('renders consumer-first box office landing copy on / when unauthenticated without calling protected events API', () => {
    const authValue = makeAuthValue({ isAuthenticated: false });

    render(
      <MemoryRouter>
        <ToastProvider>
          <AuthContext.Provider value={authValue}>
            <HomeRoute />
          </AuthContext.Provider>
        </ToastProvider>
      </MemoryRouter>,
    );

    expect(
      screen.getByRole('heading', {
        name: /find your seat at the next live event\./i,
      }),
    ).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /sign in/i })).toHaveAttribute('href', '/login');
    expect(screen.getByRole('link', { name: /create account/i })).toHaveAttribute(
      'href',
      '/register',
    );
    expect(screen.getByText(/real-time seat availability/i)).toBeInTheDocument();
    expect(screen.getByText(/flexible cancellations/i)).toBeInTheDocument();
    expect(screen.getByText(/digital ticket wallet/i)).toBeInTheDocument();
    expect(
      screen.queryByText(/jwt-protected|atomic seat locks|seeded evaluator/i),
    ).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: /demo user/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /demo admin/i })).toBeInTheDocument();
    expect(eventsApi.list).not.toHaveBeenCalled();
  });

  it('logs in via 1-click Demo User and Demo Admin preview buttons and shows alert on failure', async () => {
    const user = userEvent.setup();
    const loginMock = vi
      .fn()
      .mockResolvedValueOnce({
        id: 'u-demo',
        name: 'Demo User',
        email: 'user@eventhub.dev',
        role: 'USER',
      })
      .mockRejectedValueOnce(new Error('Service waking up'));

    const authValue = makeAuthValue({ login: loginMock });

    render(
      <MemoryRouter>
        <ToastProvider>
          <AuthContext.Provider value={authValue}>
            <LandingPage />
          </AuthContext.Provider>
        </ToastProvider>
      </MemoryRouter>,
    );

    await user.click(screen.getByRole('button', { name: /demo user/i }));
    await waitFor(() => {
      expect(loginMock).toHaveBeenNthCalledWith(1, {
        email: 'user@eventhub.dev',
        password: 'User@123',
      });
    });

    await user.click(screen.getByRole('button', { name: /demo admin/i }));
    await waitFor(() => {
      expect(loginMock).toHaveBeenNthCalledWith(2, {
        email: 'admin@eventhub.dev',
        password: 'Admin@123',
      });
    });

    expect(await screen.findByRole('alert')).toHaveTextContent(/service waking up/i);
  });

  it('renders EventsDashboardPage on / when authenticated and loads events', async () => {
    vi.mocked(eventsApi.list).mockResolvedValueOnce([]);
    const authValue = makeAuthValue({
      isAuthenticated: true,
      user: {
        id: 'u1',
        name: 'Demo User',
        email: 'user@eventhub.dev',
        role: 'USER',
      },
      token: 'jwt',
    });

    render(
      <MemoryRouter>
        <ToastProvider>
          <AuthContext.Provider value={authValue}>
            <HomeRoute />
          </AuthContext.Provider>
        </ToastProvider>
      </MemoryRouter>,
    );

    expect(await screen.findByRole('heading', { name: /upcoming events/i })).toBeInTheDocument();
    expect(eventsApi.list).toHaveBeenCalledTimes(1);
  });
});
