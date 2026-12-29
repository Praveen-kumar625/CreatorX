/* Author: Praveen Kumar Jayswal */
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { render, screen, act } from '@testing-library/react';
import { AuthProvider, useAuth } from './AuthContext';
import { auth } from './api/client';

vi.mock('./api/client', () => ({
  auth: {
    me: vi.fn(),
    login: vi.fn(),
    register: vi.fn(),
    logout: vi.fn(),
  },
}));
vi.mock('./sentry', () => ({ setUser: vi.fn() }));

function Probe() {
  const { user, loading, retryAttempt, authError, dismissSessionCheck } = useAuth();
  return (
    <div>
      <span>{loading ? 'loading' : 'ready'}</span>
      <span>{user ? `user:${user.email}` : 'no-user'}</span>
      <span>{`attempt:${retryAttempt}`}</span>
      <span>{authError ? 'auth-error' : 'no-auth-error'}</span>
      <button type="button" onClick={dismissSessionCheck}>continue</button>
    </div>
  );
}

function renderProbe() {
  return render(
    <AuthProvider>
      <Probe />
    </AuthProvider>,
  );
}

function httpError(statusCode, code) {
  const err = new Error(`HTTP ${statusCode}`);
  err.statusCode = statusCode;
  if (code) err.code = code;
  return err;
}

beforeEach(() => {
  vi.useFakeTimers();
  auth.me.mockReset();
});

afterEach(() => {
  vi.useRealTimers();
});

describe('AuthProvider session check', () => {
  it('treats a 401 as logged out and does not retry', async () => {
    auth.me.mockRejectedValue(httpError(401, 'UNAUTHORIZED'));
    renderProbe();
    await act(async () => { await vi.advanceTimersByTimeAsync(60000); });
    expect(screen.getByText('ready')).toBeInTheDocument();
    expect(screen.getByText('no-user')).toBeInTheDocument();
    expect(screen.getByText('no-auth-error')).toBeInTheDocument();
    expect(auth.me).toHaveBeenCalledTimes(1);
  });

  it('retries after a timeout and keeps the session when the server wakes', async () => {
    const timeout = new Error('Server is taking too long to respond. Please retry in a moment.');
    timeout.code = 'TIMEOUT';
    auth.me
      .mockRejectedValueOnce(timeout)
      .mockRejectedValueOnce(new TypeError('Failed to fetch'))
      .mockResolvedValue({ email: 'praveen@example.com' });
    renderProbe();
    await act(async () => { await vi.advanceTimersByTimeAsync(1000); });
    // Still checking, not logged out, while the retry is in flight.
    expect(screen.getByText('loading')).toBeInTheDocument();
    expect(screen.getByText('attempt:2')).toBeInTheDocument();
    await act(async () => { await vi.advanceTimersByTimeAsync(2000); });
    expect(screen.getByText('ready')).toBeInTheDocument();
    expect(screen.getByText('user:praveen@example.com')).toBeInTheDocument();
    expect(auth.me).toHaveBeenCalledTimes(3);
  });

  it('surfaces an unreachable-server state after retries, with a way through', async () => {
    auth.me.mockRejectedValue(new TypeError('Failed to fetch'));
    renderProbe();
    await act(async () => { await vi.advanceTimersByTimeAsync(120000); });
    expect(screen.getByText('auth-error')).toBeInTheDocument();
    expect(screen.getByText('loading')).toBeInTheDocument();
    expect(auth.me.mock.calls.length).toBeGreaterThan(1);
    await act(async () => { screen.getByText('continue').click(); });
    expect(screen.getByText('ready')).toBeInTheDocument();
    expect(screen.getByText('no-user')).toBeInTheDocument();
  });
});

describe('AuthProvider — Omega login/logout race', () => {
  it('a login resolving after logout does not resurrect the session', async () => {
    auth.me.mockRejectedValue(httpError(401, 'UNAUTHORIZED'));
    let resolveLogin;
    auth.login = vi.fn().mockReturnValue(new Promise(res => { resolveLogin = res; }));
    auth.logout = vi.fn().mockResolvedValue({});
    function RaceProbe() {
      const { user, login, logout } = useAuth();
      return (
        <div>
          <span>{user ? `user:${user.email}` : 'no-user'}</span>
          <button type="button" onClick={() => login('a@b.c', 'pw')}>do-login</button>
          <button type="button" onClick={() => logout()}>do-logout</button>
        </div>
      );
    }
    render(<AuthProvider><RaceProbe /></AuthProvider>);
    await act(async () => { await vi.advanceTimersByTimeAsync(0); });
    await act(async () => { screen.getByText('do-login').click(); });
    await act(async () => { screen.getByText('do-logout').click(); });
    await act(async () => { resolveLogin({ user: { email: 'a@b.c' } }); });
    expect(screen.getByText('no-user')).toBeInTheDocument();
  });
});
