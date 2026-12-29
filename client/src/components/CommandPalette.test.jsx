/* Author: Praveen Kumar Jayswal */
import { describe, it, expect, beforeEach, vi } from 'vitest';
import { render, screen, act } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
vi.mock('../api/client', () => ({
  setApiTranslator: vi.fn(),
  api: { search: vi.fn().mockResolvedValue({ kols: [], contacts: [], campaigns: [] }) },
}));
import { api } from '../api/client';
import CommandPalette from './CommandPalette';
import { I18nProvider } from '../i18n';
import { AuthContext } from '../AuthContext';
import { PermissionContext, createPermissionValue } from '../PermissionContext';

function wrap(ui, { user = { role: 'editor', email: 'x@y.z' } } = {}) {
  return render(
    <MemoryRouter>
      <I18nProvider>
        <AuthContext.Provider value={{ user, login: () => {}, logout: () => {}, setSessionFromApi: () => {} }}>
          <PermissionContext.Provider value={createPermissionValue({ role: user.role, permissions: user.role === 'admin' ? ['user.manage'] : [] })}>
            {ui}
          </PermissionContext.Provider>
        </AuthContext.Provider>
      </I18nProvider>
    </MemoryRouter>
  );
}

beforeEach(() => {
  // Stub fetch so the cross-entity search useEffect doesn't fire real requests.
  api.search.mockReset();
  api.search.mockResolvedValue({ kols: [], contacts: [], campaigns: [] });
});

describe('CommandPalette', () => {
  it('is closed by default (no input visible)', () => {
    wrap(<CommandPalette />);
    expect(screen.queryByRole('combobox')).toBeNull();
  });

  it('opens on Cmd-K, closes on Esc', async () => {
    wrap(<CommandPalette />);
    act(() => window.dispatchEvent(new KeyboardEvent('keydown', { key: 'k', metaKey: true })));
    expect(screen.getByRole('combobox')).toBeInTheDocument();
    act(() => window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' })));
    expect(screen.queryByRole('combobox')).toBeNull();
  });

  it('also opens on Ctrl-K (Windows / Linux)', () => {
    wrap(<CommandPalette />);
    act(() => window.dispatchEvent(new KeyboardEvent('keydown', { key: 'k', ctrlKey: true })));
    expect(screen.getByRole('combobox')).toBeInTheDocument();
  });

  it('shows admin-only nav entries when role=admin', () => {
    wrap(<CommandPalette />, { user: { role: 'admin', email: 'a@b' } });
    act(() => window.dispatchEvent(new KeyboardEvent('keydown', { key: 'k', metaKey: true })));
    // Invite Codes + Apify Runs should be present
    expect(screen.getByText(/invite codes/i)).toBeInTheDocument();
    expect(screen.getByText(/apify runs/i)).toBeInTheDocument();
    expect(screen.getByText(/^users$/i)).toBeInTheDocument();
  });

  it('hides admin-only entries for non-admin users', () => {
    wrap(<CommandPalette />, { user: { role: 'editor', email: 'a@b' } });
    act(() => window.dispatchEvent(new KeyboardEvent('keydown', { key: 'k', metaKey: true })));
    expect(screen.queryByText(/invite codes/i)).toBeNull();
    expect(screen.queryByText(/apify runs/i)).toBeNull();
    // No user.manage permission -> no /users entry either.
    expect(screen.queryByText(/^users$/i)).toBeNull();
  });

  it('filters items as the user types', async () => {
    const user = userEvent.setup();
    wrap(<CommandPalette />);
    act(() => window.dispatchEvent(new KeyboardEvent('keydown', { key: 'k', metaKey: true })));
    const input = screen.getByRole('combobox');
    await user.type(input, 'pipeline');
    // "Pipeline" still visible
    expect(screen.getByText('Pipeline')).toBeInTheDocument();
    // "Studio" no longer in the filtered list
    expect(screen.queryByText('Content Studio')).toBeNull();
  });
});

describe('CommandPalette — Omega semantics and search race', () => {
  it('exposes combobox/listbox/option semantics with an active descendant', async () => {
    const user = userEvent.setup();
    wrap(<CommandPalette />);
    act(() => window.dispatchEvent(new KeyboardEvent('keydown', { key: 'k', metaKey: true })));
    const input = screen.getByRole('combobox');
    expect(input).toHaveAttribute('aria-expanded', 'true');
    expect(screen.getByRole('listbox')).toBeInTheDocument();
    const options = screen.getAllByRole('option');
    expect(options.length).toBeGreaterThan(0);
    expect(input.getAttribute('aria-activedescendant')).toBe(options[0].id);
    await user.keyboard('{ArrowDown}');
    expect(input.getAttribute('aria-activedescendant')).toBe(options[1].id);
    expect(options[1]).toHaveAttribute('aria-selected', 'true');
  });

  it('ignores a stale search response that resolves after a newer query', async () => {
    const user = userEvent.setup();
    let resolveFirst;
    api.search
      .mockReturnValueOnce(new Promise(res => { resolveFirst = res; }))
      .mockResolvedValue({ kols: [{ id: 'k2', display_name: 'Newer Hit', platform: 'youtube', followers: 5 }], contacts: [], campaigns: [] });
    wrap(<CommandPalette />);
    act(() => window.dispatchEvent(new KeyboardEvent('keydown', { key: 'k', metaKey: true })));
    const input = screen.getByRole('combobox');
    await user.type(input, 'ab');
    // Wait out the 200ms debounce so the first search is in flight.
    await act(async () => { await new Promise(r => setTimeout(r, 300)); });
    expect(api.search).toHaveBeenCalledTimes(1);
    await user.type(input, 'c');
    await act(async () => { await new Promise(r => setTimeout(r, 300)); });
    expect(await screen.findByText(/Newer Hit/)).toBeInTheDocument();
    await act(async () => {
      resolveFirst({ kols: [{ id: 'k1', display_name: 'Stale Hit', platform: 'youtube', followers: 9 }], contacts: [], campaigns: [] });
    });
    expect(screen.queryByText(/Stale Hit/)).toBeNull();
    expect(screen.getByText(/Newer Hit/)).toBeInTheDocument();
  });
});
