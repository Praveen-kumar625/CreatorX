/* Author: Praveen Kumar Jayswal */
import React from 'react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor, act, fireEvent } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

const h = vi.hoisted(() => {
  const instances = [];
  class FakeEventSource {
    constructor(runId) { this.runId = runId; this.listeners = {}; this.closed = false; this.onerror = null; }
    addEventListener(type, fn) { (this.listeners[type] = this.listeners[type] || []).push(fn); }
    close() { this.closed = true; }
    emit(type, data = {}) {
      const payload = { type, data: JSON.stringify({ type, data }) };
      (this.listeners[type] || []).forEach(fn => fn(payload));
    }
  }
  return { instances, FakeEventSource };
});

vi.mock('../api/client', () => ({
  setApiTranslator: vi.fn(),
  api: {
    listAgents: vi.fn(),
    listAgentRuns: vi.fn(),
    getAgentCostSummary: vi.fn(),
    runAgent: vi.fn(),
    streamAgentRun: vi.fn((runId) => {
      const es = new h.FakeEventSource(runId);
      h.instances.push(es);
      return es;
    }),
  },
}));
const toastSpies = { success: vi.fn(), error: vi.fn(), warning: vi.fn(), info: vi.fn() };
vi.mock('../components/Toast', () => ({ useToast: () => toastSpies }));

import { api } from '../api/client';
import { I18nProvider } from '../i18n';
import AgentsPage from './AgentsPage';
import { PermissionContext, createPermissionValue } from '../PermissionContext';

const AGENT = { id: 'research', name: 'Research Agent', version: '1.0', description: 'Researches', capabilities: ['web'] };

function renderPage() {
  return render(<I18nProvider><PermissionContext.Provider value={createPermissionValue({ role: 'editor', permissions: ['agent.run', 'data.read'] })}><AgentsPage /></PermissionContext.Provider></I18nProvider>);
}

beforeEach(() => {
  h.instances.length = 0;
  vi.clearAllMocks();
  window.location.hash = '';
  api.listAgents.mockResolvedValue({ agents: [AGENT] });
  api.listAgentRuns.mockResolvedValue({ runs: [] });
  api.getAgentCostSummary.mockResolvedValue({ lifetime: { usdCents: 0, runs: 0, inputTokens: 0 }, today: { usdCents: 0 } });
  api.runAgent.mockResolvedValue({ runId: 'run-12345678' });
});

describe('AgentsPage — loadAll partial failure', () => {
  it('still shows agents when run history fails, and surfaces the error', async () => {
    api.listAgentRuns.mockRejectedValue(new Error('runs down'));
    renderPage();
    expect(await screen.findByText('Research Agent')).toBeInTheDocument();
    // Section error, not the "no runs yet" empty state and not toast-only.
    expect(await screen.findByText('runs down')).toBeInTheDocument();
    expect(screen.queryByText(/No agent runs yet|recent_empty/)).toBeNull();
  });
});

describe('AgentsPage — run lifecycle', () => {
  async function startRun(user) {
    renderPage();
    await screen.findByText('Research Agent');
    await user.click(screen.getByRole('button', { name: /^Run$/i }));
    const modalRun = screen.getAllByRole('button', { name: /^Run$/i }).pop();
    fireEvent.click(modalRun);
    fireEvent.click(modalRun);
    await waitFor(() => expect(h.instances.length).toBeGreaterThan(0));
    return h.instances[h.instances.length - 1];
  }

  it('starts only one run on a double click', async () => {
    const user = userEvent.setup();
    await startRun(user);
    expect(api.runAgent).toHaveBeenCalledTimes(1);
  });

  it('closes the stream and refreshes on complete, without waiting for closed', async () => {
    const user = userEvent.setup();
    const es = await startRun(user);
    const loadsBefore = api.listAgents.mock.calls.length;
    await act(async () => { es.emit('complete', { message: 'done' }); });
    expect(es.closed).toBe(true);
    await waitFor(() => expect(api.listAgents.mock.calls.length).toBeGreaterThan(loadsBefore));
  });

  it('closing the live-run card closes its stream', async () => {
    const user = userEvent.setup();
    const es = await startRun(user);
    await user.click(screen.getByRole('button', { name: /close/i }));
    expect(es.closed).toBe(true);
  });
});
