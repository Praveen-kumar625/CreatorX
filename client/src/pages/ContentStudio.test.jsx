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
      const payload = { data: JSON.stringify({ type, data }) };
      (this.listeners[type] || []).forEach(fn => fn(payload));
    }
  }
  return { instances, FakeEventSource };
});

vi.mock('../api/client', () => ({
  setApiTranslator: vi.fn(),
  api: {
    listBrandVoices: vi.fn().mockResolvedValue({ voices: [] }),
    listContentPieces: vi.fn().mockResolvedValue({ pieces: [] }),
    listPromptPresets: vi.fn().mockResolvedValue({ presets: [] }),
    usePromptPreset: vi.fn().mockResolvedValue({}),
    createPromptPreset: vi.fn(),
    createBrandVoice: vi.fn(),
    runAgent: vi.fn(),
    streamAgentRun: vi.fn((runId) => {
      const es = new h.FakeEventSource(runId);
      h.instances.push(es);
      return es;
    }),
    getAgentRun: vi.fn(),
    createContentPiece: vi.fn().mockResolvedValue({}),
    deleteContentPiece: vi.fn(),
    schedulePublish: vi.fn(),
    fetchAsDataUrl: vi.fn(),
  },
}));
const toastSpies = { success: vi.fn(), error: vi.fn(), warning: vi.fn(), info: vi.fn() };
vi.mock('../components/Toast', () => ({ useToast: () => toastSpies }));
vi.mock('../components/ConfirmDialog', () => ({ useConfirm: () => ({ confirm: vi.fn().mockResolvedValue(true) }) }));

import { api } from '../api/client';
import { I18nProvider } from '../i18n';
import { PermissionContext, createPermissionValue } from '../PermissionContext';
import ContentStudio from './ContentStudio';

function renderPage() {
  return render(<I18nProvider><PermissionContext.Provider value={createPermissionValue({ role: 'editor', permissions: ['agent.run', 'content.create', 'content.read', 'content.update'] })}><ContentStudio /></PermissionContext.Provider></I18nProvider>);
}

async function generateText(user, output = { title: 'Hello title', body: 'Hello body', hashtags: ['#x'] }) {
  await user.type(screen.getByPlaceholderText(/Announce our new AI agents/i), 'Write a launch post');
  await user.click(screen.getByRole('button', { name: /^Generate$/i }));
  await waitFor(() => expect(h.instances.length).toBeGreaterThan(0));
  const es = h.instances[h.instances.length - 1];
  await act(async () => { es.emit('complete', { output }); });
  expect(await screen.findByText(output.body)).toBeInTheDocument();
  return es;
}

beforeEach(() => {
  h.instances.length = 0;
  vi.clearAllMocks();
  api.listBrandVoices.mockResolvedValue({ voices: [] });
  api.listContentPieces.mockResolvedValue({ pieces: [] });
  api.listPromptPresets.mockResolvedValue({ presets: [] });
  api.createContentPiece.mockResolvedValue({});
  api.runAgent.mockResolvedValue({ runId: 'run-1' });
});

describe('ContentStudio — output snapshot', () => {
  it('keeps a text output as text (and saves it as its own format) after switching format', async () => {
    const user = userEvent.setup();
    renderPage();
    await generateText(user);
    await user.click(screen.getByRole('button', { name: /Image/i }));
    // Output must not vanish / be reinterpreted as an image piece.
    expect(screen.getByText('Hello body')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /^Save$/i }));
    await waitFor(() => expect(api.createContentPiece).toHaveBeenCalled());
    expect(api.createContentPiece.mock.calls[0][0].type).toBe('twitter');
  });

  it('ignores events from a superseded generation stream', async () => {
    const user = userEvent.setup();
    renderPage();
    const first = await generateText(user);
    api.runAgent.mockResolvedValue({ runId: 'run-2' });
    await user.click(screen.getByRole('button', { name: /Regenerate/i }));
    await waitFor(() => expect(h.instances.length).toBe(2));
    await act(async () => {
      first.emit('complete', { output: { title: 'Stale', body: 'Stale body' } });
    });
    expect(screen.queryByText('Stale body')).toBeNull();
    expect(screen.getByRole('button', { name: /Writing/i })).toBeDisabled();
  });
});

describe('ContentStudio — duplicate guards', () => {
  it('saves only once on a double click while the save is in flight', async () => {
    const user = userEvent.setup();
    let resolveSave;
    api.createContentPiece.mockReturnValue(new Promise(res => { resolveSave = res; }));
    renderPage();
    await generateText(user);
    const save = screen.getByRole('button', { name: /^Save$/i });
    fireEvent.click(save);
    fireEvent.click(save);
    expect(api.createContentPiece).toHaveBeenCalledTimes(1);
    await act(async () => { resolveSave({}); });
  });

  it('publishes only once and never renders an unsafe intent URL as a link', async () => {
    const user = userEvent.setup();
    api.runAgent
      .mockResolvedValueOnce({ runId: 'run-1' })
      .mockResolvedValue({ runId: 'pub-1' });
    api.getAgentRun.mockResolvedValue({
      status: 'complete',
      output: { results: [{ platform: 'twitter', text: 'hi', char_count: 2, intent_url: 'javascript:alert(1)' }] },
    });
    const { container } = renderPage();
    await generateText(user);
    const publish = screen.getByRole('button', { name: /^Publish$/i });
    fireEvent.click(publish);
    fireEvent.click(publish);
    await waitFor(() => expect(screen.getByText(/Publish package/i)).toBeInTheDocument(), { timeout: 4000 });
    const publisherCalls = api.runAgent.mock.calls.filter(c => c[0] === 'publisher');
    expect(publisherCalls).toHaveLength(1);
    expect(container.querySelector('a[href^="javascript:"]')).toBeNull();
  });
});

describe('ContentStudio — load failures and unsafe library links', () => {
  it('surfaces a library load failure instead of silently showing empty', async () => {
    api.listContentPieces.mockRejectedValue(new Error('library down'));
    renderPage();
    // Inline section error with retry, not toast-only and not library-empty.
    expect(await screen.findByText('library down')).toBeInTheDocument();
    expect(screen.queryByText(/Save a piece with the Save button/)).toBeNull();
  });

  it('does not render javascript: library image URLs', async () => {
    api.listContentPieces.mockResolvedValue({
      pieces: [{ id: 'p1', type: 'image', title: 'evil', body: 'javascript:alert(1)', status: 'draft', created_at: '2026-12-29T00:00:00Z' }],
    });
    const { container } = renderPage();
    await screen.findByText('evil');
    expect(container.querySelector('a[href^="javascript:"]')).toBeNull();
    expect(container.querySelector('img[src^="javascript:"]')).toBeNull();
  });
});

describe('ContentStudio — accessibility', () => {
  it('labels the brief field and exposes format selection state', async () => {
    renderPage();
    expect(screen.getByLabelText(/What should this say/i)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Twitter \/ X/i })).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByLabelText(/Audience/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/Brand voice/i)).toBeInTheDocument();
  });
});
