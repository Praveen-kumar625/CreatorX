/* Author: Praveen Kumar Jayswal (CreatorX adaptations). Derived from the MIT-licensed InfluenceX project — see LICENSE and NOTICE.md. */
import React, { createContext, useContext, useState, useEffect } from 'react';
import { auth } from './api/client';
import * as sentry from './sentry';

// Exported for component tests that want to render with a stubbed user.
// Production code should keep importing `useAuth` instead.
export const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUserState] = useState(null);
  const setUser = (u) => {
    setUserState(u);
    sentry.setUser(u || null);
  };
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Session is an HttpOnly cookie; ask the server who we are.
    auth.me().then(setUser).catch(() => setUser(null)).finally(() => setLoading(false));

    // Listen for forced logout events
    const handleLogout = () => { setUser(null); };
    window.addEventListener('auth:logout', handleLogout);
    return () => window.removeEventListener('auth:logout', handleLogout);
  }, []);

  const login = async (email, password) => {
    const result = await auth.login({ email, password });
    setUser(result.user);
    window.dispatchEvent(new Event('auth:login'));
    return result;
  };

  const register = async (name, email, password) => {
    const result = await auth.register({ name, email, password });
    setUser(result.user);
    window.dispatchEvent(new Event('auth:login'));
    return result;
  };

  // Seed user state from an auto-login response; the session cookie was
  // already set by the server response.
  const setSessionFromApi = (result) => {
    if (result?.user) setUser(result.user);
  };

  const logout = async () => {
    await auth.logout().catch(() => {});
    setUser(null);
    window.dispatchEvent(new Event('auth:logout'));
  };

  return (
    <AuthContext.Provider value={{ user, loading, login, register, logout, setSessionFromApi }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be inside AuthProvider');
  return ctx;
}
