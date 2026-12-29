/* Author: Praveen Kumar Jayswal */
import React from 'react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor, fireEvent } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

vi.mock('../api/client', () => ({
  setApiTranslator: vi.fn(),
  api: {
    listWorkspaceMembers: vi.fn(),
    updateWorkspace: vi.fn(),
    inviteToWorkspace: vi.fn(),
    updateMemberRole: vi.fn(),
    removeMember: vi.fn(),
    deleteWorkspace: vi.fn(),
  },
}));
const toastSpies = { success: vi.fn(), error: vi.fn(), warning: vi.fn(), info: vi.fn() };
vi.mock('../components/Toast', () => ({ useToast: () => toastSpies }));
vi.mock('../components/ConfirmDialog', () => ({ useConfirm: () => ({ confirm: vi.fn().mockResolvedValue(true) }) }));
const workspaceState = vi.hoisted(() => ({
  currentId: 'ws-1',
  currentWorkspace: { id: 'ws-1', name: 'Main WS', slug: 'main', role: 'admin', owner_user_id: 'u1' },
  refresh: vi.fn(),
  switchWorkspace: vi.fn(),
}));
vi.mock('../WorkspaceContext', () => ({ useWorkspace: () => workspaceState }));
vi.mock('../AuthContext', () => ({ useAuth: () => ({ user: { id: 'u1', email: 'a@b.c' } }) }));

import { api } from '../api/client';
import { I18nProvider } from '../i18n';
import WorkspaceSettingsPage from './WorkspaceSettingsPage';

function renderPage() {
  return render(<I18nProvider><WorkspaceSettingsPage /></I18nProvider>);
}

beforeEach(() => {
  vi.clearAllMocks();
  api.listWorkspaceMembers.mockResolvedValue({
    members: [{ id: 'u1', name: 'Praveen Kumar', email: 'a@b.c', role: 'admin', joined_at: '2026-01-01T00:00:00Z' }],
  });
});

describe('WorkspaceSettingsPage — Omega tabs/labels', () => {
  it('exposes real tab semantics with arrow-key navigation', async () => {
    const user = userEvent.setup();
    renderPage();
    const general = await screen.findByRole('tab', { name: /General/i });
    expect(general).toHaveAttribute('aria-selected', 'true');
    expect(screen.getByRole('tabpanel')).toBeInTheDocument();
    general.focus();
    await user.keyboard('{ArrowRight}');
    const members = screen.getByRole('tab', { name: /Members/i });
    expect(members).toHaveAttribute('aria-selected', 'true');
    expect(members).toHaveFocus();
  });

  it('labels the workspace name input', async () => {
    renderPage();
    expect(await screen.findByLabelText(/Workspace name/i)).toHaveValue('Main WS');
  });

  it('saves the name only once on a double click', async () => {
    const user = userEvent.setup();
    let resolveSave;
    api.updateWorkspace.mockReturnValue(new Promise(res => { resolveSave = res; }));
    renderPage();
    const input = await screen.findByLabelText(/Workspace name/i);
    await user.clear(input);
    await user.type(input, 'Renamed WS');
    const save = screen.getByRole('button', { name: /^Save$/i });
    fireEvent.click(save);
    fireEvent.click(save);
    expect(api.updateWorkspace).toHaveBeenCalledTimes(1);
    await waitFor(() => expect(api.updateWorkspace).toHaveBeenCalledWith('ws-1', { name: 'Renamed WS' }));
    resolveSave({});
  });
});
