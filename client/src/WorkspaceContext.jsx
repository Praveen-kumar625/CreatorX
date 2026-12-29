/* Author: Praveen Kumar Jayswal */
/**
 * Workspace context — keeps track of the user's current workspace and
 * propagates it to the API client via request interceptor (through the
 * X-Workspace-Id header).
 *
 * Persists the selected workspace in localStorage so refreshes preserve
 * context without a round-trip.
 */

import React, { createContext, useContext, useState, useEffect, useCallback, useRef } from 'react';
import { api } from './api/client';

const STORAGE_KEY = 'CreatorX_current_workspace';
const WorkspaceContext = createContext(null);

export function WorkspaceProvider({ children }) {
  const [workspaces, setWorkspaces] = useState([]);
  const [currentId, setCurrentIdState] = useState(() => {
    let id = null;
    try { id = localStorage.getItem(STORAGE_KEY) || null; } catch { /* private mode */ }
    if (typeof window !== 'undefined') window.__CreatorX_workspace_id = id;
    return id;
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const currentIdRef = useRef(currentId);
  const refreshSeqRef = useRef(0);

  const currentWorkspace = workspaces.find(w => w.id === currentId) || null;

  // Keep the API client's synchronous header source in step before React
  // effects run. Child pages fetch in their own mount effects, which fire
  // before this provider's effect; waiting for an effect created a race
  // where Recent plans (and other first loads) used the default workspace.
  const setCurrentId = useCallback((id) => {
    currentIdRef.current = id;
    if (typeof window !== 'undefined') window.__CreatorX_workspace_id = id;
    try {
      if (id) localStorage.setItem(STORAGE_KEY, id);
      else localStorage.removeItem(STORAGE_KEY);
    } catch { /* private mode */ }
    setCurrentIdState(id);
  }, []);

  const refresh = useCallback(async () => {
    const seq = ++refreshSeqRef.current;
    try {
      const res = await api.listWorkspaces();
      if (seq !== refreshSeqRef.current) return; // a newer refresh/logout won
      const list = Array.isArray(res?.workspaces) ? res.workspaces : [];
      setError(null);
      setWorkspaces(list);
      // If current is invalid or unset, pick the first workspace.
      if (!list.find(w => w.id === currentIdRef.current)) {
        setCurrentId(list[0]?.id || null);
      }
    } catch (e) {
      if (seq === refreshSeqRef.current) {
        // Expose the failure: silently keeping a stale/empty list made a
        // broken load indistinguishable from "no workspaces".
        setError(e);
        console.warn('[workspace] failed to load workspaces:', e.message);
      }
    } finally {
      if (seq === refreshSeqRef.current) setLoading(false);
    }
  }, [setCurrentId]);

  const switchWorkspace = useCallback((id) => {
    refreshSeqRef.current++;
    setCurrentId(id);
    // Reload so every in-memory query cache is invalidated
    window.location.reload();
  }, [setCurrentId]);

  useEffect(() => {
    refresh();
    // Re-sync when auth events fire
    const reload = () => refresh();
    const clear = () => {
      refreshSeqRef.current++;
      setError(null);
      setWorkspaces([]);
      setCurrentId(null);
      setLoading(false);
    };
    window.addEventListener('auth:login', reload);
    window.addEventListener('auth:logout', clear);
    return () => {
      refreshSeqRef.current++;
      window.removeEventListener('auth:login', reload);
      window.removeEventListener('auth:logout', clear);
    };
  }, [refresh, setCurrentId]);

  // Globally expose the current workspace id so api/client.js can pick it
  // up for the X-Workspace-Id header. Safer than a circular import.
  useEffect(() => {
    window.__CreatorX_workspace_id = currentId;
  }, [currentId]);

  return (
    <WorkspaceContext.Provider value={{
      workspaces,
      currentId,
      currentWorkspace,
      loading,
      error,
      switchWorkspace,
      refresh,
    }}>
      {children}
    </WorkspaceContext.Provider>
  );
}

export function useWorkspace() {
  const ctx = useContext(WorkspaceContext);
  if (!ctx) throw new Error('useWorkspace must be inside WorkspaceProvider');
  return ctx;
}
