/* Author: Praveen Kumar Jayswal */
import React from 'react';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

vi.mock('../api/client', () => ({
  setApiTranslator: vi.fn(),
  api: {
    listInviteCodes: vi.fn(),
    listWorkspaces: vi.fn(),
    createInviteCode: vi.fn(),
    revokeInviteCode: vi.fn(),
  },
}));
const toastSpies = { success: vi.fn(), error: vi.fn(), warning: vi.fn(), info: vi.fn() };
vi.mock('../components/Toast', () => ({ useToast: () => toastSpies }));
vi.mock('../components/ConfirmDialog', () => ({ useConfirm: () => ({ confirm: vi.fn().mockResolvedValue(true) }) }));
vi.mock('../AuthContext', () => ({ useAuth: () => ({ user: { id: 'u1', role: 'admin' } }) }));

import { api } from '../api/client';
import { I18nProvider } from '../i18n';
import InviteCodesPage, { buildSignupLink } from './InviteCodesPage';

beforeEach(() => {
  vi.clearAllMocks();
  api.listInviteCodes.mockResolvedValue({ codes: [] });
  api.listWorkspaces.mockResolvedValue({ workspaces: [{ id: 'ws-1', name: 'Main' }] });
  api.createInviteCode.mockResolvedValue({ id: 'ic-1', code: 'INFLX-7K3M9X', workspace_id: 'ws-1' });
});
afterEach(() => { vi.unstubAllEnvs(); });

describe('buildSignupLink — BASE_PATH (Vite base) awareness', () => {
  it('includes the sub-path base in the invite link', () => {
    expect(buildSignupLink('ABC 123', 'https://example.com', '/CreatorX/'))
      .toBe('https://example.com/CreatorX/#/signup?code=ABC%20123');
  });

  it('normalizes a base without a trailing slash', () => {
    expect(buildSignupLink('ABC', 'https://example.com', '/CreatorX'))
      .toBe('https://example.com/CreatorX/#/signup?code=ABC');
  });

  it('keeps root hosting unchanged', () => {
    expect(buildSignupLink('ABC', 'https://example.com', '/'))
      .toBe('https://example.com/#/signup?code=ABC');
    expect(buildSignupLink('ABC', 'https://example.com', ''))
      .toBe('https://example.com/#/signup?code=ABC');
  });

  it('page shows a base-aware link after creating a code under a sub-path build', async () => {
    vi.stubEnv('BASE_URL', '/CreatorX/');
    const user = userEvent.setup();
    render(<I18nProvider><InviteCodesPage /></I18nProvider>);
    await user.click(await screen.findByRole('button', { name: /Generate code/i }));
    expect(await screen.findByText(
      `${window.location.origin}/CreatorX/#/signup?code=INFLX-7K3M9X`
    )).toBeInTheDocument();
  });
});
