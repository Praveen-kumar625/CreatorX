/* Author: Praveen Kumar Jayswal */
import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { auth } from './api/client';
import * as sentry from './sentry';

// Exported for component tests that want to render with a stubbed user.
// Production code should keep importing `useAuth` instead.
export const AuthContext = createContext(null);

// A sleeping free-tier server can take the better part of a minute to wake
// up. One short request plus backoff retries rides out that cold start
// instead of mistaking a slow server for a logged-out user.
const ME_TIMEOUT_MS = 8000;
const RETRY_DELAYS_MS = [1000, 2000, 4000, 8000, 12000];

function isUnauthorized(err) {
  return err?.statusCode === 401 || err?.code === 'UNAUTHORIZED';
}

function isRetryable(err) {
  if (isUnauthorized(err)) return false;
  // Timeout (our own abort), a failed fetch (offline / DNS / connection
  // reset), rate limiting, and server errors can all clear on their own
  // while the server wakes up. Other 4xx responses will not.
  if (err?.code === 'TIMEOUT' || err?.code === 'RATE_LIMITED') return true;
  if (err instanceof TypeError) return true;
  const status = err?.statusCode;
  return status === undefined || status === 408 || status === 429 || status >= 500;
}

function retryDelayMs(err, attempt) {
  const backoff = RETRY_DELAYS_MS[Math.min(attempt - 1, RETRY_DELAYS_MS.length - 1)];
  if (err?.retryAfter) return Math.min(Math.max(err.retryAfter * 1000, backoff), 30000);
  return backoff;
}

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

export function AuthProvider({ children }) {
  const [user, setUserState] = useState(null);
  const [loading, setLoading] = useState(true);
  // retryAttempt is 1 for the first check and grows while we retry, so the
  // loading screen can explain the wait instead of spinning silently.
  const [retryAttempt, setRetryAttempt] = useState(1);
  // Set only when the session check could not reach the server at all.
  // That is not the same as being logged out, so the UI offers a retry
  // (and a way through to sign-in) rather than silently dropping the user
  // on the login page with a session that may still be valid.
  const [authError, setAuthError] = useState(null);
  // Every new check (or login/logout/dismiss) bumps the run id, so a slow
  // response from a superseded check can never overwrite fresher state.
  const runRef = useRef(0);

  const setUser = useCallback((u) => {
    setUserState(u);
    sentry.setUser(u || null);
  }, []);

  const checkSession = useCallback(async () => {
    const run = ++runRef.current;
    setLoading(true);
    setAuthError(null);
    for (let attempt = 1; ; attempt += 1) {
      if (run !== runRef.current) return;
      setRetryAttempt(attempt);
      try {
        const me = await auth.me(ME_TIMEOUT_MS);
        if (run !== runRef.current) return;
        setUser(me);
        setLoading(false);
        return;
      } catch (err) {
        if (run !== runRef.current) return;
        if (isUnauthorized(err)) {
          // The server answered and said there is no session. That is a
          // real logged-out state — do not retry it.
          setUser(null);
          setLoading(false);
          return;
        }
        if (!isRetryable(err) || attempt > RETRY_DELAYS_MS.length) {
          setAuthError(err);
          return; // stay on the loading screen; it offers retry/continue
        }
        await sleep(retryDelayMs(err, attempt));
      }
    }
  }, [setUser]);

  // Stop waiting on the session check and continue as logged out. Used by
  // the "Continue to sign in" button while the server is unreachable.
  const dismissSessionCheck = useCallback(() => {
    runRef.current += 1;
    setAuthError(null);
    setUser(null);
    setLoading(false);
  }, [setUser]);

  useEffect(() => {
    // Session is an HttpOnly cookie; ask the server who we are.
    checkSession();

    // Listen for forced logout events
    const handleLogout = () => {
      runRef.current += 1;
      setAuthError(null);
      setUser(null);
      setLoading(false);
    };
    window.addEventListener('auth:logout', handleLogout);
    return () => {
      runRef.current += 1;
      window.removeEventListener('auth:logout', handleLogout);
    };
  }, [checkSession, setUser]);

  const login = async (email, password) => {
    // Claim a run id up front: a logout (or newer login) during the request
    // supersedes this one, so a late response cannot resurrect a session.
    const run = ++runRef.current;
    const result = await auth.login({ email, password });
    if (run !== runRef.current) return result;
    setAuthError(null);
    setUser(result.user);
    setLoading(false);
    window.dispatchEvent(new Event('auth:login'));
    return result;
  };

  const register = async (name, email, password, website = '') => {
    const run = ++runRef.current;
    const result = await auth.register({ name, email, password, website });
    if (run !== runRef.current) return result;
    setAuthError(null);
    setUser(result.user);
    setLoading(false);
    window.dispatchEvent(new Event('auth:login'));
    return result;
  };

  // Seed user state from an auto-login response; the session cookie was
  // already set by the server response.
  const setSessionFromApi = (result) => {
    if (result?.user) {
      runRef.current += 1;
      setAuthError(null);
      setUser(result.user);
      setLoading(false);
    }
  };

  const logout = async () => {
    // Invalidate in-flight login/session checks immediately, not after the
    // network round-trip.
    runRef.current += 1;
    await auth.logout().catch(() => {});
    setAuthError(null);
    setUser(null);
    setLoading(false);
    window.dispatchEvent(new Event('auth:logout'));
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        retryAttempt,
        authError,
        retrySession: checkSession,
        dismissSessionCheck,
        login,
        register,
        logout,
        setSessionFromApi,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be inside AuthProvider');
  return ctx;
}
