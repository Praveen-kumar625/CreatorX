/* Author: Praveen Kumar Jayswal */
/**
 * Effective-permission context — the single frontend source for UI gating.
 *
 * The server stays the authority: every write route re-checks the same
 * permission with rbac.requirePermission, so hiding a button here is a UX
 * courtesy (a viewer should not be offered actions that will 403), never
 * the security boundary.
 *
 * Permissions come from GET /auth/permissions (api.getMyPermissions),
 * which returns the caller's effective { role, permissions } for the
 * current workspace context (the API client sends X-Workspace-Id). We
 * refetch whenever the signed-in user or the selected workspace changes,
 * and we fail closed: while loading, on error, or outside the provider,
 * can() is false for everything, so create/delete/send/admin actions are
 * hidden rather than flashed at a viewer and then removed.
 */
import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { api } from './api/client';
import { useAuth } from './AuthContext';
import { useWorkspace } from './WorkspaceContext';

// Exported for component tests that render with a stubbed permission set
// (same pattern as AuthContext). Production code should use usePermissions.
export const PermissionContext = createContext(null);

// Every permission that writes, sends, spends, exports, or administers.
// A caller holding none of these is read-only (the viewer role). Keep in
// step with server/rbac.js — a permission added there but not here would
// make its holders look read-only to isViewer/readOnly (can() itself is
// unaffected, since it checks the server-returned list directly).
export const WRITE_PERMISSIONS = [
  'user.manage', 'user.invite', 'user.delete',
  'campaign.create', 'campaign.update', 'campaign.delete',
  'kol.create', 'kol.update', 'kol.delete',
  'contact.create', 'contact.update', 'contact.delete',
  'email.send', 'email.approve',
  'discovery.start',
  'data.sync', 'data.export',
  'content.create', 'content.update', 'content.delete',
  'agent.run',
  'mailbox.manage', 'connection.manage', 'system.manage',
];

// Decided by the global account role, not the workspace membership
// (server/rbac.js PLATFORM_PERMISSIONS). A platform admin who is only a
// viewer in the current workspace still holds these, so they must not
// count towards "can write in this workspace" (isViewer/readOnly).
export const PLATFORM_PERMISSIONS = ['user.manage', 'user.invite', 'user.delete', 'system.manage'];

const WORKSPACE_WRITE_PERMISSIONS = WRITE_PERMISSIONS.filter(p => !PLATFORM_PERMISSIONS.includes(p));

/**
 * Build the context value from a raw { role, permissions } pair. Pure and
 * exported so tests (and the fail-closed default) construct exactly the
 * same shape the provider publishes.
 */
export function createPermissionValue({
  role = null,
  permissions = [],
  workspaceRole = null,
  globalRole = null,
  isPlatformAdmin = null,
  loading = false,
  error = null,
  refresh = null,
} = {}) {
  const list = Array.isArray(permissions) ? permissions.filter(p => typeof p === 'string') : [];
  const set = new Set(list);
  const can = (permission) => set.has(permission);
  const canAny = (perms) => Array.isArray(perms) && perms.some(p => set.has(p));
  const canAll = (perms) => Array.isArray(perms) && perms.every(p => set.has(p));
  // ready = we have an answer from the server (success or failure is
  // distinguished by `error`). Until then role-derived flags stay false so
  // nothing admin/viewer-specific renders on a guess.
  const ready = !loading && !error && role !== null;
  const readOnly = ready && !canAny(WORKSPACE_WRITE_PERMISSIONS);
  // Platform admin = global admin (user.manage). Workspace admin = admin
  // membership in the current workspace; they get workspace-scoped admin
  // permissions (deletes, mailbox/connection manage) but not user.*.
  const platformAdmin = typeof isPlatformAdmin === 'boolean' ? isPlatformAdmin : can('user.manage');
  return {
    role,
    permissions: list,
    workspaceRole,
    globalRole,
    loading,
    error,
    ready,
    can,
    canAny,
    canAll,
    isPlatformAdmin: platformAdmin,
    // Either flavour of admin — for the ADMIN badge/dot and workspace
    // admin actions. Surfaces that need one specific flavour must check
    // can('user.manage') (platform, e.g. /users nav) or workspaceRole.
    isAdmin: platformAdmin || workspaceRole === 'admin' || role === 'admin',
    isViewer: readOnly,
    readOnly,
    refresh,
  };
}

// Outside a provider (isolated component tests, a future route mounted
// above the provider) gating fails closed instead of crashing or, worse,
// offering write actions to everyone.
const FAIL_CLOSED = createPermissionValue({
  error: new Error('usePermissions used outside PermissionProvider'),
});

export function PermissionProvider({ children }) {
  const { user } = useAuth();
  const { currentId: workspaceId } = useWorkspace();
  const [state, setState] = useState({ role: null, permissions: [], workspaceRole: null, globalRole: null, isPlatformAdmin: null, loading: false, error: null });
  // Every fetch claims a sequence number; a slow response for a previous
  // user/workspace must never overwrite the current one's permissions.
  const seqRef = useRef(0);

  const fetchPermissions = useCallback(async ({ clear = false } = {}) => {
    const seq = ++seqRef.current;
    if (!user) {
      setState({ role: null, permissions: [], workspaceRole: null, globalRole: null, isPlatformAdmin: null, loading: false, error: null });
      return;
    }
    // On user/workspace change we clear first: keeping the previous
    // workspace's admin permissions on screen while the new set loads
    // would briefly offer actions the caller may not hold here.
    setState(prev => ({
      role: clear ? null : prev.role,
      permissions: clear ? [] : prev.permissions,
      workspaceRole: clear ? null : prev.workspaceRole,
      globalRole: clear ? null : prev.globalRole,
      isPlatformAdmin: clear ? null : prev.isPlatformAdmin,
      loading: true,
      error: null,
    }));
    try {
      const res = await api.getMyPermissions();
      if (seq !== seqRef.current) return;
      setState({
        role: res?.role || 'viewer',
        permissions: Array.isArray(res?.permissions) ? res.permissions : [],
        // Present on the workspace-effective endpoint; absent on older
        // servers, where role/permissions are already the global set.
        workspaceRole: res?.workspaceRole || null,
        globalRole: res?.globalRole || null,
        isPlatformAdmin: typeof res?.isPlatformAdmin === 'boolean' ? res.isPlatformAdmin : null,
        loading: false,
        error: null,
      });
    } catch (e) {
      if (seq !== seqRef.current) return;
      // Fail closed: an unreachable permissions endpoint hides write
      // actions; reads still work and the server still enforces RBAC.
      setState({ role: null, permissions: [], workspaceRole: null, globalRole: null, isPlatformAdmin: null, loading: false, error: e });
    }
  }, [user]);

  const userId = user?.id || user?.email || null;
  useEffect(() => {
    fetchPermissions({ clear: true });
    return () => { seqRef.current += 1; };
    // workspaceId: effective permissions are workspace-scoped, so a
    // workspace switch (or the provider settling on the first workspace)
    // must re-ask the server rather than reuse the previous set.
  }, [fetchPermissions, userId, workspaceId]);

  const refresh = useCallback(() => fetchPermissions(), [fetchPermissions]);

  const value = useMemo(
    () => createPermissionValue({ ...state, refresh }),
    [state, refresh],
  );

  return <PermissionContext.Provider value={value}>{children}</PermissionContext.Provider>;
}

export function usePermissions() {
  return useContext(PermissionContext) || FAIL_CLOSED;
}

/**
 * Declarative gate: <Can permission="campaign.create"><button…/></Can>
 * or <Can anyOf={['email.send', 'email.approve']} fallback={…}>.
 */
export function Can({ permission, anyOf, allOf, fallback = null, children }) {
  const { can, canAny, canAll } = usePermissions();
  let allowed = true;
  if (permission) allowed = allowed && can(permission);
  if (anyOf) allowed = allowed && canAny(anyOf);
  if (allOf) allowed = allowed && canAll(allOf);
  return allowed ? children : fallback;
}
