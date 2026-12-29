/* Author: Praveen Kumar Jayswal */
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { renderHook, waitFor } from '@testing-library/react';

vi.mock('../api/client', () => ({ auth: { setupStatus: vi.fn() } }));
import { auth } from '../api/client';
import useSetupStatus from './useSetupStatus';

describe('useSetupStatus', () => {
  beforeEach(() => vi.clearAllMocks());

  it('reports setupRequired once the server answers', async () => {
    auth.setupStatus.mockResolvedValue({ setupRequired: true, registrationOpen: true });
    const { result } = renderHook(() => useSetupStatus());
    expect(result.current.status).toBe('loading');
    await waitFor(() => expect(result.current.status).toBe('ready'));
    expect(result.current.setupRequired).toBe(true);
  });

  it('retries through a cold start instead of silently hiding setup', async () => {
    auth.setupStatus
      .mockRejectedValueOnce(new Error('waking'))
      .mockResolvedValue({ setupRequired: false, registrationOpen: false });
    const { result } = renderHook(() => useSetupStatus());
    await waitFor(() => expect(result.current.status).toBe('ready'), { timeout: 5000 });
    expect(auth.setupStatus).toHaveBeenCalledTimes(2);
    expect(result.current.setupRequired).toBe(false);
  });
});
