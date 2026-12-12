import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';
import { Navbar } from '../src/components/Navbar';
import { AuthContext, AuthContextValue } from '../src/context/AuthContext';

function makeAuth(overrides: Partial<AuthContextValue>): AuthContextValue {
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

describe('Navbar (RTL)', () => {
  it('renders Events and My Bookings without Admin link for regular USER and signs out cleanly', async () => {
    const user = userEvent.setup();
    const logoutMock = vi.fn();

    render(
      <MemoryRouter>
        <AuthContext.Provider
          value={makeAuth({
            isAuthenticated: true,
            isAdmin: false,
            user: { id: 'u1', name: 'Demo Attendee', email: 'user@eventhub.dev', role: 'USER' },
            logout: logoutMock,
          })}
        >
          <Navbar />
        </AuthContext.Provider>
      </MemoryRouter>,
    );

    expect(screen.getByRole('link', { name: /^events$/i })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /my bookings/i })).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: /^admin$/i })).not.toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /sign out/i }));
    expect(logoutMock).toHaveBeenCalledTimes(1);
  });

  it('renders Admin navigation link when signed in as ADMIN', () => {
    render(
      <MemoryRouter>
        <AuthContext.Provider
          value={makeAuth({
            isAuthenticated: true,
            isAdmin: true,
            user: { id: 'a1', name: 'Admin Craftsperson', email: 'admin@eventhub.dev', role: 'ADMIN' },
          })}
        >
          <Navbar />
        </AuthContext.Provider>
      </MemoryRouter>,
    );

    expect(screen.getByRole('link', { name: /^admin$/i })).toBeInTheDocument();
  });
});
