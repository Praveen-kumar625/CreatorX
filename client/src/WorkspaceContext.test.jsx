/* Author: Praveen Kumar Jayswal */
import React from 'react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, act, waitFor } from '@testing-library/react';
import { WorkspaceProvider, useWorkspace } from './WorkspaceContext';
import { api } from './api/client';

vi.mock('./api/client', () => ({
  api: { listWorkspaces: vi.fn() },
}));

function Probe() {
  const { currentId, loading, workspaces } = useWorkspace();
  return (
    <div>
      <span>{loading ? 'loading' : 'ready'}</span>
      <span>{`current:${currentId || 'none'}`}</span>
      <span>{`spaces:${workspaces.map(w => w.id).join(',')}`}</span>
    </div>
  );
}

function deferred() {
  let resolve;
  const promise = new Promise(res => { resolve = res; });
  return { promise, resolve };
}

beforeEach(() => {
  vi.clearAllMocks();
  localStorage.clear();
  delete window.__CreatorX_workspace_id;
});

describe('WorkspaceProvider loading race', () => {
  it('publishes the persisted workspace synchronously, then replaces a stale id', async () => {
    localStorage.setItem('CreatorX_current_workspace', 'stale-workspace');
    api.listWorkspaces.mockResolvedValue({
      workspaces: [{ id: 'ws-1', name: 'Main' }],
    });

    render(<WorkspaceProvider><Probe /></WorkspaceProvider>);

    // Child mount effects run before provider effects; the header source
    // must already be populated during the first render.
    expect(window.__CreatorX_workspace_id).toBe('stale-workspace');
    expect(await screen.findByText('current:ws-1')).toBeInTheDocument();
    expect(window.__CreatorX_workspace_id).toBe('ws-1');
    expect(localStorage.getItem('CreatorX_current_workspace')).toBe('ws-1');
  });

  it('ignores a slower earlier refresh after a newer refresh wins', async () => {
    localStorage.setItem('CreatorX_current_workspace', 'ws-old');
    const first = deferred();
    const second = deferred();
    api.listWorkspaces
      .mockReturnValueOnce(first.promise)
      .mockReturnValueOnce(second.promise);

    render(<WorkspaceProvider><Probe /></WorkspaceProvider>);
    await act(async () => { window.dispatchEvent(new Event('auth:login')); });

    await act(async () => {
      second.resolve({ workspaces: [{ id: 'ws-new', name: 'New' }] });
    });
    expect(await screen.findByText('current:ws-new')).toBeInTheDocument();
    expect(screen.getByText('spaces:ws-new')).toBeInTheDocument();

    await act(async () => {
      first.resolve({ workspaces: [{ id: 'ws-old', name: 'Old' }] });
    });
    await waitFor(() => expect(screen.getByText('ready')).toBeInTheDocument());
    expect(screen.getByText('current:ws-new')).toBeInTheDocument();
    expect(screen.getByText('spaces:ws-new')).toBeInTheDocument();
    expect(window.__CreatorX_workspace_id).toBe('ws-new');
  });
});
