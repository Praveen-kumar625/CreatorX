/* Author: Praveen Kumar Jayswal */
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { api, currentWorkspaceId } from './client';

beforeEach(() => {
  localStorage.clear();
  delete window.__CreatorX_workspace_id;
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('api workspace header', () => {
  it('uses the persisted workspace on the very first request', async () => {
    localStorage.setItem('CreatorX_current_workspace', 'ws-selected');
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
      headers: { get: () => null },
      json: async () => ({ plans: [] }),
    });
    vi.stubGlobal('fetch', fetchMock);

    expect(currentWorkspaceId()).toBe('ws-selected');
    await api.listConductorPlans();

    expect(fetchMock).toHaveBeenCalledWith(
      '/api/conductor/plans',
      expect.objectContaining({
        headers: expect.objectContaining({ 'X-Workspace-Id': 'ws-selected' }),
      }),
    );
  });

  it('encodes conductor plan ids and forwards an abort signal', async () => {
    const controller = new AbortController();
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
      headers: { get: () => null },
      json: async () => ({ id: 'plan/with spaces' }),
    });
    vi.stubGlobal('fetch', fetchMock);

    await api.getConductorPlan('plan/with spaces', { signal: controller.signal });

    expect(fetchMock.mock.calls[0][0]).toBe('/api/conductor/plans/plan%2Fwith%20spaces');
    expect(fetchMock.mock.calls[0][1].signal).toBeInstanceOf(AbortSignal);
  });
});

describe('api response handling', () => {
  it('non-JSON success is an error, not silent {}', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({
      ok: true, status: 200, headers: { get: () => null },
      json: async () => { throw new SyntaxError('not json'); },
    }));
    await expect(api.listConductorPlans()).rejects.toMatchObject({ code: 'BAD_RESPONSE' });
  });
});
