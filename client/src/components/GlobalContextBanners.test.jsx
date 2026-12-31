/* Author: Praveen Kumar Jayswal */
import React from 'react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';

const h = vi.hoisted(() => ({ workspace: {}, campaign: {} }));
vi.mock('../WorkspaceContext', () => ({ useWorkspace: () => h.workspace }));
vi.mock('../CampaignContext', () => ({ useCampaign: () => h.campaign }));

import { I18nProvider } from '../i18n';
import GlobalContextBanners from './GlobalContextBanners';

function renderBanners() {
  return render(<I18nProvider><GlobalContextBanners /></I18nProvider>);
}

beforeEach(() => {
  h.workspace = { error: null, refresh: vi.fn() };
  h.campaign = { error: null, refreshCampaigns: vi.fn() };
});

describe('GlobalContextBanners', () => {
  it('renders nothing when both context loads succeeded (genuinely empty is not an error)', () => {
    const { container } = renderBanners();
    expect(container.querySelector('[data-testid="global-context-banner"]')).toBeNull();
  });

  it('shows workspace and campaign failures separately, each with its own retry', () => {
    h.workspace.error = new Error('workspaces down');
    h.campaign.error = new Error('campaigns down');
    renderBanners();
    expect(screen.getByText(/Could not load your workspaces/)).toBeInTheDocument();
    expect(screen.getByText('workspaces down')).toBeInTheDocument();
    expect(screen.getByText(/Could not load campaigns/)).toBeInTheDocument();
    expect(screen.getByText('campaigns down')).toBeInTheDocument();
    const retries = screen.getAllByRole('button', { name: 'Retry' });
    expect(retries).toHaveLength(2);
    fireEvent.click(retries[0]);
    expect(h.workspace.refresh).toHaveBeenCalledTimes(1);
    fireEvent.click(retries[1]);
    expect(h.campaign.refreshCampaigns).toHaveBeenCalledTimes(1);
  });
});
