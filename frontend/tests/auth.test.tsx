import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';
import { AuthContext, AuthContextValue } from '../src/context/AuthContext';
import { ToastProvider } from '../src/context/ToastContext';
import { LoginPage } from '../src/pages/LoginPage';
import { RegisterPage } from '../src/pages/RegisterPage';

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

describe('Auth Pages (RTL)', () => {
  it('fills demo credentials and submits LoginPage, displaying errors on failure', async () => {
    const user = userEvent.setup();
    const loginMock = vi.fn().mockRejectedValueOnce(new Error('Invalid email or password'));
    const authValue = makeAuthValue({ login: loginMock });

    render(
      <MemoryRouter>
        <ToastProvider>
          <AuthContext.Provider value={authValue}>
            <LoginPage />
          </AuthContext.Provider>
        </ToastProvider>
      </MemoryRouter>,
    );

    await user.click(screen.getByRole('button', { name: /demo admin/i }));
    expect(screen.getByLabelText(/email/i)).toHaveValue('admin@eventhub.dev');
    expect(screen.getByLabelText(/password/i)).toHaveValue('Admin@123');

    await user.click(screen.getByRole('button', { name: /sign in/i }));

    await waitFor(() => {
      expect(loginMock).toHaveBeenCalledWith({
        email: 'admin@eventhub.dev',
        password: 'Admin@123',
      });
    });

    expect(await screen.findByRole('alert')).toHaveTextContent(/invalid email or password/i);
  });

  it('validates short password client-side on RegisterPage and submits valid registration', async () => {
    const user = userEvent.setup();
    const registerMock = vi.fn().mockResolvedValueOnce({
      id: 'u1',
      name: 'Nikhil Koltharkar',
      email: 'nikhil@example.com',
      role: 'USER',
    });
    const authValue = makeAuthValue({ register: registerMock });

    render(
      <MemoryRouter>
        <ToastProvider>
          <AuthContext.Provider value={authValue}>
            <RegisterPage />
          </AuthContext.Provider>
        </ToastProvider>
      </MemoryRouter>,
    );

    await user.type(screen.getByLabelText(/full name/i), 'Nikhil Koltharkar');
    await user.type(screen.getByLabelText(/email/i), 'nikhil@example.com');
    await user.type(screen.getByLabelText(/password/i), '123');
    await user.click(screen.getByRole('button', { name: /create account/i }));

    expect(await screen.findByRole('alert')).toHaveTextContent(/at least 6 characters/i);
    expect(registerMock).not.toHaveBeenCalled();

    await user.clear(screen.getByLabelText(/password/i));
    await user.type(screen.getByLabelText(/password/i), 'Password123!');
    await user.click(screen.getByRole('button', { name: /create account/i }));

    await waitFor(() => {
      expect(registerMock).toHaveBeenCalledWith({
        name: 'Nikhil Koltharkar',
        email: 'nikhil@example.com',
        password: 'Password123!',
      });
    });
  });
});
