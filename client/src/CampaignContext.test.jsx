/* Author: Praveen Kumar Jayswal */
import React from 'react';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, act, waitFor } from '@testing-library/react';
import { CampaignProvider, useCampaign } from './CampaignContext';
import { AuthContext } from './AuthContext';
import { api } from './api/client';

vi.mock('./api/client', () => ({
  setApiTranslator: vi.fn(),
  api: { getCampaigns: vi.fn() },
}));

function Probe() {
  const { campaigns, selectedCampaignId, loading, error } = useCampaign();
  return (
    <div>
      <span>{loading ? 'loading' : 'ready'}</span>
      <span>{`campaigns:${campaigns.map(c => c.id).join(',')}`}</span>
      <span>{`selected:${selectedCampaignId || 'none'}`}</span>
      <span>{error ? `error:${error.message}` : 'no-error'}</span>
    </div>
  );
}

function renderWithUser(user) {
  return render(
    <AuthContext.Provider value={{ user }}>
      <CampaignProvider><Probe /></CampaignProvider>
    </AuthContext.Provider>
  );
}

beforeEach(() => {
  vi.clearAllMocks();
  localStorage.clear();
});
afterEach(() => { vi.restoreAllMocks(); });

describe('CampaignProvider — Omega repairs', () => {
  it('surfaces a load error instead of silently showing no campaigns', async () => {
    api.getCampaigns.mockRejectedValue(new Error('campaigns down'));
    renderWithUser({ id: 'u1' });
    expect(await screen.findByText('error:campaigns down')).toBeInTheDocument();
    expect(screen.getByText('ready')).toBeInTheDocument();
  });

  it('ignores a stale response after the user logs out', async () => {
    let resolveFetch;
    api.getCampaigns.mockReturnValue(new Promise(res => { resolveFetch = res; }));
    const { rerender } = renderWithUser({ id: 'u1' });
    rerender(
      <AuthContext.Provider value={{ user: null }}>
        <CampaignProvider><Probe /></CampaignProvider>
      </AuthContext.Provider>
    );
    await act(async () => { resolveFetch([{ id: 'c1', name: 'One' }]); });
    await waitFor(() => expect(screen.getByText('campaigns:')).toBeInTheDocument());
    expect(screen.queryByText('campaigns:c1')).toBeNull();
  });

  it('does not crash when localStorage throws (private mode)', async () => {
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => { throw new Error('denied'); });
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => { throw new Error('denied'); });
    api.getCampaigns.mockResolvedValue([{ id: 'c1', name: 'One' }]);
    renderWithUser({ id: 'u1' });
    expect(await screen.findByText('campaigns:c1')).toBeInTheDocument();
    expect(screen.getByText('selected:c1')).toBeInTheDocument();
  });

  it('tolerates a malformed (non-array) campaigns payload', async () => {
    api.getCampaigns.mockResolvedValue({ unexpected: true });
    renderWithUser({ id: 'u1' });
    expect(await screen.findByText('ready')).toBeInTheDocument();
    expect(screen.getByText('campaigns:')).toBeInTheDocument();
  });
});
