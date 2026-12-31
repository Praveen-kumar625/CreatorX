/* Author: Praveen Kumar Jayswal */
import React from 'react';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { I18nProvider } from '../i18n';
import GoogleSsoAdminCard from './GoogleSsoAdminCard';

function renderCard() {
  return render(<I18nProvider><GoogleSsoAdminCard /></I18nProvider>);
}

beforeEach(() => { vi.restoreAllMocks(); });
afterEach(() => { vi.unstubAllGlobals(); });

describe('GoogleSsoAdminCard', () => {
  it('unconfigured: explains why the login button is hidden and what env to set, without a secret field', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: true, json: async () => ({ configured: false }) }));
    const { container } = renderCard();
    expect(await screen.findByText('not configured')).toBeInTheDocument();
    expect(screen.getByText(/hidden on the login page/)).toBeInTheDocument();
    expect(screen.getByText('GOOGLE_OAUTH_CLIENT_ID')).toBeInTheDocument();
    expect(screen.getByText(/\/api\/auth\/google\/callback/)).toBeInTheDocument();
    // Support UI only: never collect the client secret in the browser.
    expect(container.querySelector('input[type="password"]')).toBeNull();
    expect(fetch).toHaveBeenCalledWith('/api/auth/google/status');
  });

  it('configured: reports the on state', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: true, json: async () => ({ configured: true }) }));
    renderCard();
    expect(await screen.findByText('configured')).toBeInTheDocument();
    expect(screen.getByText(/appears on the login page/)).toBeInTheDocument();
  });

  it('status fetch failure is an error state with retry, not "not configured"', async () => {
    const fetchMock = vi.fn()
      .mockRejectedValueOnce(new Error('status down'))
      .mockResolvedValue({ ok: true, json: async () => ({ configured: true }) });
    vi.stubGlobal('fetch', fetchMock);
    renderCard();
    expect(await screen.findByText('status down')).toBeInTheDocument();
    expect(screen.queryByText('not configured')).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Retry' }));
    expect(await screen.findByText('configured')).toBeInTheDocument();
  });
});
