/* Author: Praveen Kumar Jayswal */
import React from 'react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';

vi.mock('./api/client', () => ({
  setApiTranslator: vi.fn(),
  api: {
    getMyPermissions: vi.fn(),
    listWorkspaces: vi.fn(),
  },
}));

import { api } from './api/client';
import { AuthContext } from './AuthContext';
import { WorkspaceProvider } from './WorkspaceContext';
import {
  PermissionProvider,
  usePermissions,
  createPermissionValue,
  Can,
} from './PermissionContext';

const VIEWER_PERMS = ['campaign.read', 'kol.read', 'contact.read', 'discovery.read', 'data.read', 'content.read'];
const EDITOR_PERMS = [...VIEWER_PERMS, 'campaign.create', 'kol.create', 'kol.update', 'contact.create', 'email.send', 'agent.run'];
const ADMIN_PERMS = [...EDITOR_PERMS, 'user.manage', 'user.invite', 'user.delete', 'kol.delete', 'campaign.delete', 'content.delete', 'mailbox.manage', 'connection.manage'];

describe('createPermissionValue', () => {
  it('viewer is read-only: no create/delete/send/admin', () => {
    const v = createPermissionValue({ role: 'viewer', permissions: VIEWER_PERMS });
    expect(v.can('campaign.read')).toBe(true);
    expect(v.can('campaign.create')).toBe(false);
    expect(v.can('kol.delete')).toBe(false);
    expect(v.can('email.send')).toBe(false);
    expect(v.can('user.manage')).toBe(false);
    expect(v.isViewer).toBe(true);
    expect(v.readOnly).toBe(true);
    expect(v.isAdmin).toBe(false);
    expect(v.ready).toBe(true);
  });

  it('editor can create/send but not delete or manage users', () => {
    const v = createPermissionValue({ role: 'editor', permissions: EDITOR_PERMS });
    expect(v.can('campaign.create')).toBe(true);
    expect(v.can('email.send')).toBe(true);
    expect(v.can('kol.delete')).toBe(false);
    expect(v.can('user.manage')).toBe(false);
    expect(v.isViewer).toBe(false);
    expect(v.isAdmin).toBe(false);
  });

  it('admin is flagged via user.manage and can delete', () => {
    const v = createPermissionValue({ role: 'admin', permissions: ADMIN_PERMS });
    expect(v.isAdmin).toBe(true);
    expect(v.can('kol.delete')).toBe(true);
    expect(v.isViewer).toBe(false);
  });

  it('while loading, nothing is granted and no role flag is guessed', () => {
    const v = createPermissionValue({ loading: true });
    expect(v.can('campaign.read')).toBe(false);
    expect(v.ready).toBe(false);
    expect(v.isViewer).toBe(false);
    expect(v.isAdmin).toBe(false);
  });

  it('platform admin viewing as workspace viewer: admin badge, still read-only here', () => {
    const v = createPermissionValue({
      role: 'viewer',
      workspaceRole: 'viewer',
      globalRole: 'admin',
      isPlatformAdmin: true,
      permissions: [...VIEWER_PERMS, 'user.manage', 'user.invite', 'user.delete', 'system.manage'],
    });
    expect(v.isAdmin).toBe(true);
    expect(v.isPlatformAdmin).toBe(true);
    expect(v.can('user.manage')).toBe(true);
    expect(v.can('campaign.create')).toBe(false);
    expect(v.isViewer).toBe(true);
  });

  it('workspace admin without platform role: admin, but no user management', () => {
    const v = createPermissionValue({
      role: 'admin',
      workspaceRole: 'admin',
      globalRole: 'viewer',
      isPlatformAdmin: false,
      permissions: [...EDITOR_PERMS, 'kol.delete', 'mailbox.manage', 'connection.manage'],
    });
    expect(v.isAdmin).toBe(true);
    expect(v.isPlatformAdmin).toBe(false);
    expect(v.can('user.manage')).toBe(false);
    expect(v.can('kol.delete')).toBe(true);
    expect(v.isViewer).toBe(false);
  });

  it('canAny/canAll compose permission lists', () => {
    const v = createPermissionValue({ role: 'editor', permissions: EDITOR_PERMS });
    expect(v.canAny(['user.manage', 'email.send'])).toBe(true);
    expect(v.canAny(['user.manage', 'kol.delete'])).toBe(false);
    expect(v.canAll(['campaign.create', 'email.send'])).toBe(true);
    expect(v.canAll(['campaign.create', 'user.manage'])).toBe(false);
  });
});

function Probe() {
  const { role, can, isAdmin, isViewer, loading } = usePermissions();
  return (
    <div>
      <span>{loading ? 'loading' : `role:${role}`}</span>
      <span>{can('campaign.create') ? 'can-create' : 'no-create'}</span>
      <span>{isAdmin ? 'admin-badge' : 'no-admin-badge'}</span>
      <span>{isViewer ? 'viewer' : 'not-viewer'}</span>
      <Can permission="email.send"><button type="button">Send</button></Can>
      <Can anyOf={['user.manage', 'user.invite']} fallback={<span>no-user-admin</span>}>
        <button type="button">Manage users</button>
      </Can>
    </div>
  );
}

function renderProvider(user) {
  return render(
    <AuthContext.Provider value={{ user, login: () => {}, logout: () => {}, setSessionFromApi: () => {} }}>
      <WorkspaceProvider>
        <PermissionProvider>
          <Probe />
        </PermissionProvider>
      </WorkspaceProvider>
    </AuthContext.Provider>,
  );
}

beforeEach(() => {
  vi.clearAllMocks();
  api.listWorkspaces.mockResolvedValue({ workspaces: [{ id: 'w1', name: 'Main' }] });
});

describe('PermissionProvider', () => {
  it('loads effective permissions via getMyPermissions and gates a viewer', async () => {
    api.getMyPermissions.mockResolvedValue({ role: 'viewer', permissions: VIEWER_PERMS });
    renderProvider({ id: 'u1', role: 'viewer', email: 'v@x.y' });
    expect(await screen.findByText('role:viewer')).toBeInTheDocument();
    expect(screen.getByText('no-create')).toBeInTheDocument();
    expect(screen.getByText('viewer')).toBeInTheDocument();
    expect(screen.getByText('no-admin-badge')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Send' })).toBeNull();
    expect(screen.queryByRole('button', { name: 'Manage users' })).toBeNull();
    expect(screen.getByText('no-user-admin')).toBeInTheDocument();
    expect(api.getMyPermissions).toHaveBeenCalled();
  });

  it('exposes admin state for the badge/nav gating', async () => {
    api.getMyPermissions.mockResolvedValue({ role: 'admin', permissions: ADMIN_PERMS });
    renderProvider({ id: 'u2', role: 'admin', email: 'a@x.y' });
    expect(await screen.findByText('role:admin')).toBeInTheDocument();
    expect(screen.getByText('can-create')).toBeInTheDocument();
    expect(screen.getByText('admin-badge')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Send' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Manage users' })).toBeInTheDocument();
  });

  it('fails closed when the permissions request errors', async () => {
    api.getMyPermissions.mockRejectedValue(new Error('boom'));
    renderProvider({ id: 'u3', role: 'admin', email: 'a@x.y' });
    await waitFor(() => expect(screen.getByText('no-create')).toBeInTheDocument());
    expect(screen.getByText('no-admin-badge')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Send' })).toBeNull();
  });

  it('does not fetch permissions when logged out', async () => {
    renderProvider(null);
    await waitFor(() => expect(api.listWorkspaces).toHaveBeenCalled());
    expect(api.getMyPermissions).not.toHaveBeenCalled();
    expect(screen.getByText('no-create')).toBeInTheDocument();
  });
});

describe('usePermissions outside a provider', () => {
  it('fails closed instead of throwing or granting writes', () => {
    render(<Probe />);
    expect(screen.getByText('no-create')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Send' })).toBeNull();
  });
});
