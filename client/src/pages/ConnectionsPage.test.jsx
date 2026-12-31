/* Author: Praveen Kumar Jayswal */
import React from 'react';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, waitFor, act, fireEvent } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

vi.mock('../api/client', () => ({
  setApiTranslator: vi.fn(),
  API_BASE: '/api',
  csrfHeaders: () => ({}),
  api: {
    listPublishPlatforms: vi.fn(),
    listScheduledPublishes: vi.fn(),
    listMailboxes: vi.fn(),
    getGmailOAuthStatus: vi.fn(),
    initOAuth: vi.fn(),
    initGmailOAuth: vi.fn(),
    disconnectPlatform: vi.fn(),
    cancelScheduledPublish: vi.fn(),
    createMailbox: vi.fn(),
    updateMailbox: vi.fn(),
    deleteMailbox: vi.fn(),
    verifyMailbox: vi.fn(),
    dnsCheckMailbox: vi.fn(),
  },
}));
const toastSpies = { success: vi.fn(), error: vi.fn(), warning: vi.fn(), info: vi.fn() };
vi.mock('../components/Toast', () => ({ useToast: () => toastSpies }));
vi.mock('../components/ConfirmDialog', () => ({ useConfirm: () => ({ confirm: vi.fn().mockResolvedValue(true) }) }));
vi.mock('../components/ByokCard', () => ({ default: () => null }));

import { api } from '../api/client';
import { I18nProvider } from '../i18n';
import { PermissionContext, createPermissionValue } from '../PermissionContext';
import ConnectionsPage from './ConnectionsPage';

function renderPage() {
  return render(<I18nProvider><PermissionContext.Provider value={createPermissionValue({ role: 'admin', permissions: ['mailbox.manage', 'connection.manage', 'content.delete', 'data.read'] })}><ConnectionsPage /></PermissionContext.Provider></I18nProvider>);
}

beforeEach(() => {
  vi.clearAllMocks();
  api.listPublishPlatforms.mockResolvedValue({ platforms: [] });
  api.listScheduledPublishes.mockResolvedValue({ items: [] });
  api.listMailboxes.mockResolvedValue({ items: [], envFallback: null });
  api.getGmailOAuthStatus.mockResolvedValue({ configured: false });
});
afterEach(() => { vi.useRealTimers(); });

describe('ConnectionsPage — Omega repairs', () => {
  it('a slower earlier loadAll does not overwrite a newer refresh', async () => {
    vi.useFakeTimers();
    let resolveFirst;
    api.listPublishPlatforms
      .mockReturnValueOnce(new Promise(res => { resolveFirst = res; }))
      .mockResolvedValue({ platforms: [{ id: 'newer', label: 'Newer Platform', configured: true }] });
    renderPage();
    // 15s background refresh fires while the first load is still in flight.
    await act(async () => { await vi.advanceTimersByTimeAsync(15000); });
    expect(screen.getByText('Newer Platform')).toBeInTheDocument();
    await act(async () => {
      resolveFirst({ platforms: [{ id: 'stale', label: 'Stale Platform', configured: true }] });
      await vi.advanceTimersByTimeAsync(0);
    });
    expect(screen.queryByText('Stale Platform')).toBeNull();
    expect(screen.getByText('Newer Platform')).toBeInTheDocument();
  });

  it('submits an API-key connect only once on a double submit', async () => {
    const user = userEvent.setup();
    api.listPublishPlatforms.mockResolvedValue({
      platforms: [{ id: 'ghost', label: 'Ghost', kind: 'api_key', configured: true, fields: [{ name: 'admin_api_key', label: 'Admin API Key', type: 'password' }] }],
    });
    let resolveFetch;
    global.fetch = vi.fn().mockReturnValue(new Promise(res => { resolveFetch = res; }));
    renderPage();
    await user.click(await screen.findByRole('button', { name: /Connect Ghost/i }));
    await user.type(screen.getByLabelText(/Admin API Key/i), 'id123:secret456');
    const submit = screen.getByRole('button', { name: /^Connect$/i });
    fireEvent.click(submit);
    fireEvent.click(submit);
    expect(global.fetch).toHaveBeenCalledTimes(1);
    await act(async () => { resolveFetch({ ok: true, json: async () => ({ account_name: 'blog' }) }); });
  });

  it('never renders an unsafe scheduled-publish intent URL as a link', async () => {
    api.listScheduledPublishes.mockResolvedValue({
      items: [{
        id: 's1', status: 'complete', platforms: ['twitter'],
        scheduled_at: '2026-12-29T00:00:00Z',
        content_snapshot: { title: 'Post' },
        result: { results: [{ platform: 'twitter', intent_url: 'javascript:alert(1)' }] },
      }],
    });
    const { container } = renderPage();
    await screen.findByText('Post');
    expect(container.querySelector('a[href^="javascript:"]')).toBeNull();
  });

  it('does not crash on a mailbox row with a missing provider', async () => {
    api.listMailboxes.mockResolvedValue({
      items: [{ id: 'm1', from_email: 'a@b.c', from_name: 'A', status: 'active' }],
      envFallback: null,
    });
    renderPage();
    expect(await screen.findByText(/a@b\.c/)).toBeInTheDocument();
  });
});


describe('ConnectionsPage — section error vs empty', () => {
  it('mailbox fetch failure shows an error with retry, not the empty-mailbox state', async () => {
    api.listMailboxes.mockRejectedValue(new Error('mailboxes down'));
    renderPage();
    expect(await screen.findByText('mailboxes down')).toBeInTheDocument();
    expect(screen.queryByText(/No mailboxes yet|mailbox_empty/)).toBeNull();
  });
});
