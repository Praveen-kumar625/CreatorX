/* Author: Praveen Kumar Jayswal */
import React, { useState, useEffect, useRef } from 'react';
import { safeHref } from '../utils/safeUrl';
import { api } from '../api/client';
import { useToast } from '../components/Toast';
import { useConfirm } from '../components/ConfirmDialog';
import { useI18n } from '../i18n';
import { usePermissions } from '../PermissionContext';
import Modal from '../components/Modal';
import FormField from '../components/FormField';
import ErrorCard from '../components/ErrorCard';
import { toLocalInputValue, localInputValueToIso } from '../utils/datetime';
import { isSafeHttpUrl, isSafeImageSrc } from '../utils/safeUrl';

// Audit D-5: only follow image-download links to provider domains we
// actually use. Defends against a compromised LLM/agent returning a
// phishing URL; the user gets a generic notice instead of a download.
const IMAGE_HOST_ALLOWLIST = [
  'replicate.delivery', 'replicate.com',
  'fal.ai', 'fal.media',
  'volcengine.com', 'doubao.com', 'ark.cn-beijing.volces.com',
  'aiartdrop.com',
  'storage.googleapis.com', // GCS — our own bucket
  'oss-cn-beijing.aliyuncs.com', 'aliyuncs.com',
  // data: URLs are also fine; checked separately.
];
function isSafeImageUrl(url) {
  if (!url) return false;
  if (url.startsWith('data:image/')) return true;
  if (url.startsWith('blob:')) return true;
  try {
    const u = new URL(url, window.location.origin);
    if (u.protocol !== 'https:' && u.protocol !== 'http:') return false;
    return IMAGE_HOST_ALLOWLIST.some(h => u.hostname === h || u.hostname.endsWith('.' + h));
  } catch {
    return false;
  }
}

export default function ContentStudio() {
  const [format, setFormat] = useState('twitter');
  const [brief, setBrief] = useState('');
  const [audience, setAudience] = useState('');
  const [keywords, setKeywords] = useState('');
  const [cta, setCta] = useState('');
  const [imageSize, setImageSize] = useState('2k');
  const [enrichPrompt, setEnrichPrompt] = useState(true);
  const { t } = useI18n();
  const { can } = usePermissions();

  const FORMATS = [
    { id: 'twitter', label: t('studio.format_twitter'), emoji: '𝕏', hint: t('studio.hint_twitter'), kind: 'text' },
    { id: 'linkedin', label: t('studio.format_linkedin'), emoji: 'in', hint: t('studio.hint_linkedin'), kind: 'text' },
    { id: 'blog', label: t('studio.format_blog'), emoji: '✎', hint: t('studio.hint_blog'), kind: 'text' },
    { id: 'email', label: t('studio.format_email'), emoji: '✉', hint: t('studio.hint_email'), kind: 'text' },
    { id: 'caption', label: t('studio.format_caption'), emoji: '#', hint: t('studio.hint_caption'), kind: 'text' },
    { id: 'youtube-short', label: t('studio.format_youtube_short'), emoji: '▷', hint: t('studio.hint_youtube_short'), kind: 'text' },
    { id: 'image', label: t('studio.format_image'), emoji: '🖼', hint: t('studio.hint_image'), kind: 'image' },
  ];

  const currentFormat = FORMATS.find(f => f.id === format);
  const isImage = currentFormat?.kind === 'image';
  const [voiceId, setVoiceId] = useState('');
  const [voices, setVoices] = useState([]);
  const [pieces, setPieces] = useState([]);
  const [piecesError, setPiecesError] = useState(null);
  const [isGenerating, setIsGenerating] = useState(false);
  const [events, setEvents] = useState([]);
  const [currentOutput, setCurrentOutput] = useState(null);
  // Snapshot of the format the current output was generated AS. Switching
  // the format picker afterwards must not reinterpret (or save/publish) a
  // text piece as an image piece or vice versa.
  const [outputMeta, setOutputMeta] = useState(null);
  const outputFormat = outputMeta?.format || format;
  const outputIsImage = outputMeta ? outputMeta.kind === 'image' : isImage;
  const [activeRunId, setActiveRunId] = useState(null);
  const srcRef = useRef(null);
  const toast = useToast();
  const { confirm: confirmDialog } = useConfirm();
  const [publishResults, setPublishResults] = useState(null);
  const [isPublishing, setIsPublishing] = useState(false);
  const [presets, setPresets] = useState([]);
  const [showScheduleModal, setShowScheduleModal] = useState(false);
  const [scheduleAt, setScheduleAt] = useState('');
  const [showVoiceModal, setShowVoiceModal] = useState(false);
  const [voiceForm, setVoiceForm] = useState({ name: '', tone_words: '', do_examples: '', dont_examples: '', is_default: false });
  const [isSavingVoice, setIsSavingVoice] = useState(false);
  const [isSavingPiece, setIsSavingPiece] = useState(false);
  const pollRef = useRef(null);
  const genRef = useRef(0);
  const generatingRef = useRef(false);
  const savingRef = useRef(false);
  const publishingRef = useRef(false);
  const schedulingRef = useRef(false);
  const presetsSeqRef = useRef(0);
  const piecesSeqRef = useRef(0);

  useEffect(() => {
    loadVoices();
    loadPieces();
    return () => {
      if (srcRef.current) srcRef.current.close();
      if (pollRef.current) clearInterval(pollRef.current);
      genRef.current++;
    };
  }, []);

  useEffect(() => { loadPresets(); }, [format, isImage]);

  async function loadPresets() {
    const seq = ++presetsSeqRef.current;
    try {
      const type = isImage ? 'image' : 'text';
      const r = await api.listPromptPresets({ type, limit: 12 });
      if (seq !== presetsSeqRef.current) return;
      setPresets(Array.isArray(r.presets) ? r.presets : []);
    } catch (e) {
      if (seq === presetsSeqRef.current) toast.error(e.message);
    }
  }

  function applyPreset(preset) {
    setBrief(preset.prompt);
    api.usePromptPreset(preset.id).catch(() => {});
    toast.success(t('studio.applied_preset', { name: preset.name }));
  }

  async function saveAsPreset() {
    if (!brief.trim()) return;
    const name = window.prompt(isImage ? t('studio.save_preset_prompt_image') : t('studio.save_preset_prompt_text'));
    if (!name) return;
    try {
      await api.createPromptPreset({
        name,
        prompt: brief.trim(),
        type: isImage ? 'image' : 'text',
        agent_id: isImage ? 'content-visual' : 'content-text',
      });
      toast.success(t('studio.saved_preset', { name }));
      loadPresets();
    } catch (e) {
      toast.error(e.message);
    }
  }

  const [scheduling, setScheduling] = useState(false);
  async function handleSchedule() {
    if (!currentOutput || schedulingRef.current) return;
    schedulingRef.current = true;
    setScheduling(true);
    const content = outputIsImage
      ? { title: currentOutput.original_brief || '', body: currentOutput.url || '', image_url: currentOutput.url }
      : {
          title: currentOutput.title,
          body: currentOutput.body,
          cta: currentOutput.cta,
          hashtags: currentOutput.hashtags || [],
        };
    try {
      await api.schedulePublish({
        platforms: defaultPlatformsFor(outputFormat),
        scheduled_at: localInputValueToIso(scheduleAt),
        content,
        mode: 'intent',
      });
      toast.success(t('studio.scheduled'));
      setShowScheduleModal(false);
    } catch (e) {
      toast.error(e.message);
    } finally { schedulingRef.current = false; setScheduling(false); }
  }

  async function loadVoices() {
    try {
      const r = await api.listBrandVoices();
      setVoices(r.voices || []);
      return r.voices || [];
    } catch (e) {
      toast.error(e.message);
      return [];
    }
  }

  async function handleCreateVoice() {
    if (!voiceForm.name.trim() || isSavingVoice) return;
    setIsSavingVoice(true);
    try {
      const split = (s) => s.split(',').map(x => x.trim()).filter(Boolean);
      const created = await api.createBrandVoice({
        name: voiceForm.name.trim(),
        tone_words: split(voiceForm.tone_words),
        do_examples: split(voiceForm.do_examples),
        dont_examples: split(voiceForm.dont_examples),
        is_default: voiceForm.is_default,
      });
      const list = await loadVoices();
      const id = created?.id || created?.voice?.id || list.find(v => v.name === voiceForm.name.trim())?.id;
      if (id) setVoiceId(id);
      setShowVoiceModal(false);
      setVoiceForm({ name: '', tone_words: '', do_examples: '', dont_examples: '', is_default: false });
      toast.success(t('studio.brand_voice_created'));
    } catch (e) {
      toast.error(e.message);
    } finally {
      setIsSavingVoice(false);
    }
  }
  async function loadPieces() {
    const seq = ++piecesSeqRef.current;
    try {
      const r = await api.listContentPieces({ limit: 20 });
      if (seq !== piecesSeqRef.current) return;
      setPieces(Array.isArray(r.pieces) ? r.pieces : []);
      setPiecesError(null);
    } catch (e) {
      // A failed library load must not look like an empty library.
      if (seq === piecesSeqRef.current) setPiecesError(e);
    }
  }

  async function handleGenerate() {
    if (!brief.trim()) {
      toast.error(t('studio.brief_required'));
      return;
    }
    if (generatingRef.current) return;
    generatingRef.current = true;
    const gen = ++genRef.current;
    const genFormat = format;
    const genIsImage = isImage;
    setIsGenerating(true);
    setCurrentOutput(null);
    setOutputMeta(null);
    setPublishResults(null);
    setEvents([{ type: 'started', data: { agent: 'content-text' } }]);

    const voice = voices.find(v => v.id === voiceId);
    const agentId = genIsImage ? 'content-visual' : 'content-text';
    const input = genIsImage
      ? {
          brief: brief.trim(),
          mode: enrichPrompt ? 'enrich' : 'direct',
          size: imageSize,
          aspect: audience.trim() || undefined,
          brand_voice: voice ? { tone_words: voice.tone_words } : undefined,
        }
      : {
          format: genFormat,
          brief: brief.trim(),
          audience: audience.trim() || undefined,
          keywords: keywords.split(',').map(k => k.trim()).filter(Boolean),
          cta: cta.trim() || undefined,
          brand_voice: voice ? {
            tone_words: voice.tone_words,
            do_examples: voice.do_examples,
            dont_examples: voice.dont_examples,
          } : undefined,
        };

    try {
      const r = await api.runAgent(agentId, input);
      setActiveRunId(r.runId);
      // Close any previous stream (e.g. Regenerate while the old one is
      // still open) so EventSources don't pile up.
      if (srcRef.current) {
        srcRef.current.close();
        srcRef.current = null;
      }
      const src = api.streamAgentRun(r.runId);
      srcRef.current = src;

      for (const ev of ['started', 'progress', 'thinking', 'partial', 'complete', 'error']) {
        src.addEventListener(ev, (e) => {
          // Events from a superseded generation must not overwrite the
          // current one (regenerate while the old stream is still open).
          if (gen !== genRef.current) return;
          try {
            const parsed = JSON.parse(e.data);
            setEvents(prev => [...prev, { type: ev, ...(parsed || {}) }]);
            if (ev === 'complete') {
              setCurrentOutput(parsed.data?.output || null);
              setOutputMeta({ format: genFormat, kind: genIsImage ? 'image' : 'text' });
              generatingRef.current = false;
              setIsGenerating(false);
              src.close();
              if (srcRef.current === src) srcRef.current = null;
            }
            if (ev === 'error') {
              toast.error(parsed.data?.message || t('studio.publisher_failed'));
              generatingRef.current = false;
              setIsGenerating(false);
              src.close();
              if (srcRef.current === src) srcRef.current = null;
            }
          } catch { /* ignore */ }
        });
      }
      src.addEventListener('closed', () => {
        src.close();
        if (srcRef.current === src) srcRef.current = null;
        if (gen !== genRef.current) return;
        generatingRef.current = false;
        setIsGenerating(false);
      });
      // Transport failure (cold start, proxy drop): EventSource would
      // reconnect forever and leave "Generating…" stuck. Poll the run
      // row to its terminal state instead.
      src.onerror = () => {
        if (gen !== genRef.current) { src.close(); return; }
        src.close();
        if (srcRef.current === src) srcRef.current = null;
        if (pollRef.current) clearInterval(pollRef.current);
        let tries = 0;
        pollRef.current = setInterval(async () => {
          if (gen !== genRef.current) { clearInterval(pollRef.current); pollRef.current = null; return; }
          tries++;
          try {
            const run = await api.getAgentRun(r.runId);
            if (gen !== genRef.current) return;
            if (run.status === 'complete') {
              clearInterval(pollRef.current); pollRef.current = null;
              setCurrentOutput(run.output?.output || run.output || null);
              setOutputMeta({ format: genFormat, kind: genIsImage ? 'image' : 'text' });
              generatingRef.current = false;
              setIsGenerating(false);
            } else if (run.status === 'error' || tries > 60) {
              clearInterval(pollRef.current); pollRef.current = null;
              toast.error(run.error || t('studio.publisher_failed'));
              generatingRef.current = false;
              setIsGenerating(false);
            }
          } catch {
            if (tries > 60) {
              clearInterval(pollRef.current); pollRef.current = null;
              generatingRef.current = false;
              setIsGenerating(false);
            }
          }
        }, 3000);
      };
    } catch (e) {
      if (gen !== genRef.current) return;
      toast.error(e.message);
      generatingRef.current = false;
      setIsGenerating(false);
    }
  }

  async function handleSave() {
    if (!currentOutput || savingRef.current) return;
    savingRef.current = true;
    setIsSavingPiece(true);
    try {
      if (outputIsImage) {
        let persistedUrl = currentOutput.url;
        let persistedBytes = null;
        try {
          toast.info(t('studio.persisting_image'), 2000);
          const r = await api.fetchAsDataUrl(currentOutput.url);
          persistedUrl = r.data_url;
          persistedBytes = r.byte_size;
        } catch (e) {
          toast.error(t('studio.persist_failed', { error: e.message }));
        }
        await api.createContentPiece({
          type: 'image',
          title: currentOutput.original_brief || '',
          body: persistedUrl,
          status: 'draft',
          metadata: {
            prompt: currentOutput.prompt,
            size: currentOutput.size,
            provider: currentOutput.provider,
            model: currentOutput.model,
            original_url: currentOutput.url,
            persisted_bytes: persistedBytes,
          },
          created_by_agent_run_id: activeRunId,
        });
      } else {
        await api.createContentPiece({
          type: outputFormat,
          title: currentOutput.title || '',
          body: currentOutput.body || '',
          status: 'draft',
          metadata: {
            hashtags: currentOutput.hashtags,
            cta: currentOutput.cta,
            word_count: currentOutput.word_count,
            reasoning: currentOutput.reasoning,
          },
          created_by_agent_run_id: activeRunId,
        });
      }
      toast.success(t('studio.saved_library'));
      await loadPieces();
    } catch (e) {
      toast.error(e.message);
    } finally {
      savingRef.current = false;
      setIsSavingPiece(false);
    }
  }

  function handleCopy() {
    if (!currentOutput) return;
    const text = currentOutput.title
      ? `${currentOutput.title}\n\n${currentOutput.body}${currentOutput.hashtags?.length ? '\n\n' + currentOutput.hashtags.join(' ') : ''}`
      : currentOutput.body;
    if (!navigator.clipboard?.writeText) { toast.error(t('common.error')); return; }
    navigator.clipboard.writeText(text)
      .then(() => toast.success(t('studio.copied')))
      .catch(() => toast.error(t('common.error')));
  }

  async function handlePublish(platforms) {
    if (!currentOutput || publishingRef.current) return;
    publishingRef.current = true;
    setIsPublishing(true);
    try {
      const content = outputIsImage
        ? { title: currentOutput.original_brief || '', body: currentOutput.original_brief || '', image_url: currentOutput.url }
        : {
            title: currentOutput.title,
            body: currentOutput.body,
            cta: currentOutput.cta,
            hashtags: currentOutput.hashtags || [],
          };
      const r = await api.runAgent('publisher', { content, platforms });
      let tries = 0;
      while (tries < 120) {
        await new Promise(res => setTimeout(res, 500));
        const run = await api.getAgentRun(r.runId);
        if (run.status === 'complete') {
          setPublishResults(Array.isArray(run.output?.results) ? run.output.results : []);
          break;
        }
        if (run.status === 'error') {
          throw new Error(run.error || t('studio.publisher_failed'));
        }
        tries++;
      }
      if (tries >= 120) throw new Error(t('studio.publisher_failed'));
    } catch (e) {
      toast.error(e.message);
    } finally {
      publishingRef.current = false;
      setIsPublishing(false);
    }
  }

  async function handleDelete(pieceId) {
    const ok = await confirmDialog(t('studio.delete_piece'), { danger: true, confirmText: t('common.delete') });
    if (!ok) return;
    try {
      await api.deleteContentPiece(pieceId);
      toast.success(t('studio.deleted'));
      loadPieces();
    } catch (e) {
      toast.error(e.message);
    }
  }

  return (
    <div className="page-container fade-in">
      <div className="page-header">
        <div>
          <h2>{t('studio.title')}</h2>
          <p>{t('studio.subtitle')}</p>
        </div>
      </div>

      <div className="responsive-split-equal" style={{ gap: 20 }}>
        <div className="card">
          <h3 style={{ marginBottom: 14 }}>{t('studio.brief')}</h3>

          <label className="form-label">{t('studio.format')}</label>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 6, marginBottom: 16 }}>
            {FORMATS.map(f => (
              <button
                key={f.id}
                type="button"
                aria-pressed={format === f.id}
                onClick={() => setFormat(f.id)}
                style={{
                  padding: '10px 8px', border: `1px solid ${format === f.id ? 'var(--accent)' : 'var(--border)'}`,
                  background: format === f.id ? 'var(--accent-light)' : 'var(--bg-input)',
                  color: format === f.id ? 'var(--accent)' : 'var(--text-primary)',
                  borderRadius: 8, cursor: 'pointer', fontSize: 12, textAlign: 'left',
                  fontFamily: 'inherit', transition: 'all 0.15s',
                }}
              >
                <div style={{ fontSize: 16, marginBottom: 2 }}>{f.emoji}</div>
                <div style={{ fontWeight: 600 }}>{f.label}</div>
                <div style={{ fontSize: 10, color: 'var(--text-muted)' }}>{f.hint}</div>
              </button>
            ))}
          </div>

          {presets.length > 0 && (
            <div style={{ marginBottom: 14 }}>
              <label className="form-label" style={{ fontSize: 12 }}>{t('studio.your_presets')}</label>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                {presets.map(p => (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => applyPreset(p)}
                    style={{
                      padding: '4px 10px', fontSize: 11, borderRadius: 14,
                      border: '1px solid var(--border)', background: 'var(--bg-input)',
                      color: 'var(--text-secondary)', cursor: 'pointer', fontFamily: 'inherit',
                    }}
                    title={p.prompt.slice(0, 200)}
                  >
                    {p.name}{p.use_count > 0 ? ` · ${p.use_count}` : ''}
                  </button>
                ))}
              </div>
            </div>
          )}

          <div className="form-group">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <label className="form-label" htmlFor="studio-brief">{isImage ? t('studio.brief_label_image') : t('studio.brief_label_text')}</label>
              {brief.trim() && can('content.create') && (
                <button
                  onClick={saveAsPreset}
                  style={{
                    fontSize: 11, color: 'var(--accent)', background: 'none',
                    border: 'none', cursor: 'pointer', padding: 0,
                  }}
                  title={t('studio.save_preset_tip')}
                >{t('studio.save_preset')}</button>
              )}
            </div>
            <textarea
              id="studio-brief"
              className="form-textarea"
              placeholder={isImage ? t('studio.brief_placeholder_image') : t('studio.brief_placeholder_text')}
              value={brief}
              onChange={e => setBrief(e.target.value)}
              style={{ minHeight: 110 }}
            />
          </div>

          {isImage && (
            <div className="form-row">
              <div className="form-group">
                <label className="form-label" htmlFor="studio-size">{t('studio.size')}</label>
                <select id="studio-size" className="form-select" value={imageSize} onChange={e => setImageSize(e.target.value)}>
                  <option value="2k">{t('studio.size_2k')}</option>
                  <option value="3k">{t('studio.size_3k')}</option>
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">{t('studio.prompt_enrichment')}</label>
                <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 13, padding: '10px 0', cursor: 'pointer' }}>
                  <input type="checkbox" checked={enrichPrompt} onChange={e => setEnrichPrompt(e.target.checked)} />
                  {t('studio.enrich_hint')}
                </label>
              </div>
            </div>
          )}

          <div className="form-row">
            <div className="form-group">
              <label className="form-label" htmlFor="studio-audience">{isImage ? t('studio.aspect') : t('studio.audience')}</label>
              <input id="studio-audience" className="form-input" placeholder={isImage ? t('studio.aspect_placeholder') : t('studio.audience_placeholder')} value={audience} onChange={e => setAudience(e.target.value)} />
            </div>
            <div className="form-group">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <label className="form-label" htmlFor="studio-voice">{t('studio.brand_voice')}</label>
                {can('content.create') && (
                <button
                  type="button"
                  onClick={() => setShowVoiceModal(true)}
                  style={{ fontSize: 11, color: 'var(--accent)', background: 'none', border: 'none', cursor: 'pointer', padding: 0 }}
                >{t('studio.brand_voice_new')}</button>
                )}
              </div>
              <select id="studio-voice" className="form-select" value={voiceId} onChange={e => setVoiceId(e.target.value)}>
                <option value="">{t('studio.brand_voice_none')}</option>
                {voices.map(v => <option key={v.id} value={v.id}>{v.name}{v.is_default ? t('studio.brand_voice_default_suffix') : ''}</option>)}
              </select>
            </div>
          </div>

          {!isImage && (
            <div className="form-row">
              <div className="form-group">
                <label className="form-label" htmlFor="studio-keywords">{t('studio.keywords')}</label>
                <input id="studio-keywords" className="form-input" placeholder={t('studio.keywords_placeholder')} value={keywords} onChange={e => setKeywords(e.target.value)} />
              </div>
              <div className="form-group">
                <label className="form-label" htmlFor="studio-cta">{t('studio.cta')}</label>
                <input id="studio-cta" className="form-input" placeholder={t('studio.cta_placeholder')} value={cta} onChange={e => setCta(e.target.value)} />
              </div>
            </div>
          )}

          <button
            className="btn btn-primary"
            onClick={handleGenerate}
            disabled={isGenerating || !brief.trim() || !can('agent.run')}
            style={{ width: '100%', fontSize: 15, padding: 12 }}
          >
            {isGenerating ? t('studio.generating') : t('studio.generate')}
          </button>
        </div>

        <div className="card">
          <h3 style={{ marginBottom: 14 }}>{t('studio.output')}</h3>

          {isGenerating && (
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 12, fontSize: 13, color: 'var(--accent)' }}>
                <div className="loading-pulse" style={{ width: 8, height: 8, borderRadius: 4, background: 'var(--accent)' }} />
                {t('studio.writing_with_claude')}
              </div>
              <div style={{
                maxHeight: 200, overflowY: 'auto', fontFamily: 'monospace',
                fontSize: 11, background: 'var(--bg-input)', borderRadius: 8, padding: 10,
              }}>
                {events.map((e, i) => (
                  <div key={i} style={{ marginBottom: 2, opacity: e.type === 'started' || e.type === 'progress' ? 1 : 0.6 }}>
                    <span style={{ color: 'var(--accent)' }}>[{e.type}]</span>{' '}
                    {e.data?.message || e.data?.step || ''}
                  </div>
                ))}
              </div>
            </div>
          )}

          {!isGenerating && !currentOutput && (
            <div className="empty-state" style={{ padding: 40 }}>
              <p>{t('studio.empty_output')}</p>
            </div>
          )}

          {currentOutput && outputIsImage && currentOutput.url && (
            <div>
              {isSafeImageSrc(currentOutput.url) ? (
              <img
                src={currentOutput.url}
                alt={currentOutput.original_brief || 'Generated image'}
                loading="lazy" decoding="async"
                style={{
                  width: '100%', borderRadius: 8, border: '1px solid var(--border)',
                  marginBottom: 12,
                }}
              />
              ) : (
                <div role="alert" style={{ fontSize: 13, color: 'var(--danger)', marginBottom: 12 }}>
                  {t('studio.unsafe_url')}
                </div>
              )}
              <details style={{ marginBottom: 12 }}>
                <summary style={{ fontSize: 12, color: 'var(--text-muted)', cursor: 'pointer' }}>
                  {t('studio.prompt_used', { count: currentOutput.prompt?.length || 0 })}
                </summary>
                <div style={{
                  fontSize: 12, color: 'var(--text-secondary)', marginTop: 6,
                  lineHeight: 1.5, padding: 10, background: 'var(--bg-input)', borderRadius: 6,
                }}>
                  {currentOutput.prompt}
                </div>
              </details>
              <div className="btn-group">
                {can('content.create') && <button className="btn btn-primary btn-sm" onClick={handleSave} disabled={isSavingPiece}>{t('studio.save')}</button>}
                {isSafeImageUrl(currentOutput.url) ? (
                  <a
                    className="btn btn-secondary btn-sm"
                    href={safeHref(currentOutput.url)}
                    target="_blank"
                    rel="noopener noreferrer"
                    download
                  >{t('studio.open_download')}</a>
                ) : (
                  <button
                    className="btn btn-secondary btn-sm"
                    disabled
                    title={t('studio.unsafe_url_hint')}
                  >{t('studio.unsafe_url')}</button>
                )}
                {can('agent.run') && <button className="btn btn-secondary btn-sm" onClick={handleGenerate} disabled={isGenerating}>{t('studio.regenerate')}</button>}
              </div>
              <div style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 8 }}>
                {currentOutput.size} · {currentOutput.provider} · {currentOutput.model}
              </div>
            </div>
          )}

          {currentOutput && !outputIsImage && (
            <div>
              {currentOutput.title && (
                <div style={{ fontSize: 18, fontWeight: 700, marginBottom: 12 }}>{currentOutput.title}</div>
              )}
              <div style={{
                whiteSpace: 'pre-wrap', fontSize: 14, lineHeight: 1.6,
                background: 'var(--bg-input)', padding: 14, borderRadius: 8,
                border: '1px solid var(--border)', marginBottom: 12,
              }}>
                {currentOutput.body}
              </div>
              {currentOutput.hashtags?.length > 0 && (
                <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginBottom: 12 }}>
                  {currentOutput.hashtags.map((h, i) => (
                    <span key={`${h}-${i}`} style={{ fontSize: 12, color: 'var(--accent)' }}>{String(h).startsWith('#') ? h : '#' + h}</span>
                  ))}
                </div>
              )}
              {currentOutput.reasoning && (
                <details style={{ marginBottom: 12 }}>
                  <summary style={{ fontSize: 12, color: 'var(--text-muted)', cursor: 'pointer' }}>{t('studio.reasoning')}</summary>
                  <div style={{ fontSize: 12, color: 'var(--text-secondary)', marginTop: 6, lineHeight: 1.5 }}>
                    {currentOutput.reasoning}
                  </div>
                </details>
              )}
              <div className="btn-group">
                {can('content.create') && <button className="btn btn-primary btn-sm" onClick={handleSave} disabled={isSavingPiece}>{t('studio.save')}</button>}
                <button className="btn btn-secondary btn-sm" onClick={handleCopy}>{t('studio.copy')}</button>
                {can('agent.run') && <button className="btn btn-secondary btn-sm" onClick={handleGenerate} disabled={isGenerating}>{t('studio.regenerate')}</button>}
                {can('agent.run') && (
                  <button className="btn btn-secondary btn-sm" onClick={() => handlePublish(defaultPlatformsFor(outputFormat))} disabled={isPublishing}>
                    {isPublishing ? '...' : t('studio.publish')}
                  </button>
                )}
                {can('content.create') && (
                <button className="btn btn-secondary btn-sm" onClick={() => {
                  const now = new Date();
                  now.setHours(now.getHours() + 1, 0, 0, 0);
                  setScheduleAt(toLocalInputValue(now));
                  setShowScheduleModal(true);
                }}>{t('studio.schedule')}</button>
                )}
              </div>
              {currentOutput.word_count && (
                <div style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 10 }}>
                  {t('studio.words', { count: currentOutput.word_count })}
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {publishResults && publishResults.length > 0 && (
        <div className="card" style={{ marginTop: 20 }}>
          <div className="card-header">
            <h3>{t('studio.publish_package', { count: publishResults.length })}</h3>
            <button className="btn-icon" onClick={() => setPublishResults(null)} aria-label={t('common.close')} title={t('common.close')}>✕</button>
          </div>
          <p style={{ fontSize: 12, color: 'var(--text-muted)', margin: '0 0 14px' }}>
            {t('studio.publish_note')}
          </p>
          <div className="responsive-cards-lg">
            {publishResults.map(r => (
              <div key={r.platform} className="card" style={{ padding: 14, border: '1px solid var(--border)' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'start', marginBottom: 8 }}>
                  <span className="badge badge-purple" style={{ fontSize: 11, textTransform: 'capitalize' }}>{r.platform}</span>
                  <span style={{ fontSize: 11, color: r.char_count > (r.char_limit || Infinity) ? 'var(--danger)' : 'var(--text-muted)' }}>
                    {r.char_count}{r.char_limit ? ` / ${r.char_limit}` : ''}
                  </span>
                </div>
                {r.error ? (
                  <div style={{ color: 'var(--danger)', fontSize: 12 }}>{r.error}</div>
                ) : (
                  <>
                    <div style={{
                      fontSize: 12, color: 'var(--text-secondary)', lineHeight: 1.5,
                      background: 'var(--bg-input)', padding: 10, borderRadius: 6,
                      maxHeight: 120, overflow: 'auto', whiteSpace: 'pre-wrap',
                      marginBottom: 8,
                    }}>
                      {r.text}
                    </div>
                    {r.tweets && r.tweets.length > 1 && (
                      <details style={{ marginBottom: 8, fontSize: 11 }}>
                        <summary style={{ color: 'var(--text-muted)', cursor: 'pointer' }}>
                          {t('studio.full_thread', { count: r.tweets.length })}
                        </summary>
                        <ol style={{ paddingLeft: 20, marginTop: 6 }}>
                          {r.tweets.map((tw, i) => (
                            <li key={i} style={{ marginBottom: 6, color: 'var(--text-secondary)' }}>{tw}</li>
                          ))}
                        </ol>
                      </details>
                    )}
                    {r.warnings && r.warnings.length > 0 && (
                      <div style={{ fontSize: 11, color: 'var(--warning)', marginBottom: 8 }}>
                        ⚠ {r.warnings.join(' ')}
                      </div>
                    )}
                    <div style={{ display: 'flex', gap: 6 }}>
                      {isSafeHttpUrl(r.intent_url) ? (
                      <a
                        className="btn btn-primary btn-sm"
                        href={safeHref(r.intent_url)}
                        target="_blank"
                        rel="noopener noreferrer"
                        style={{ flex: 1, textAlign: 'center', textDecoration: 'none' }}
                      >
                        {t('studio.open_in', { platform: r.platform })}
                      </a>
                      ) : (
                      <button className="btn btn-secondary btn-sm" disabled style={{ flex: 1 }}>
                        {t('studio.unsafe_url')}
                      </button>
                      )}
                      <button
                        className="btn btn-secondary btn-sm"
                        onClick={async () => {
                          try {
                            await navigator.clipboard.writeText(r.text);
                            toast.success(t('studio.copied_platform', { platform: r.platform }));
                          } catch { toast.error(t('common.copy_failed')); }
                        }}
                        aria-label={t('studio.copy_text')}
                        title={t('studio.copy_text')}
                      >
                        <span aria-hidden="true">📋</span>
                      </button>
                    </div>
                  </>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="card" style={{ marginTop: 20 }}>
        <h3 style={{ marginBottom: 14 }}>{t('studio.library', { count: pieces.length })}</h3>
        {piecesError && pieces.length === 0 ? (
          <ErrorCard error={piecesError} onRetry={loadPieces} compact />
        ) : pieces.length === 0 ? (
          <div className="empty-state"><p>{t('studio.library_empty')}</p></div>
        ) : (
          <div className="responsive-cards">
            {pieces.map(p => (
              <div key={p.id} className="card" style={{ padding: 14, border: '1px solid var(--border)' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'start', marginBottom: 6 }}>
                  <span className="badge badge-gray" style={{ fontSize: 10 }}>{p.type}</span>
                  {can('content.delete') && <button className="btn-icon" onClick={() => handleDelete(p.id)} style={{ padding: 4 }} aria-label={t('common.delete')} title={t('common.delete')}>🗑</button>}
                </div>
                {p.type === 'image' && p.body && isSafeImageSrc(p.body) ? (
                  <a href={safeHref(p.body)} target="_blank" rel="noopener noreferrer">
                    <img
                      src={p.body}
                      alt={p.title || 'Image'} loading="lazy" decoding="async"
                      style={{ width: '100%', height: 160, objectFit: 'cover', borderRadius: 6, marginBottom: 6, background: 'var(--bg-input)' }}
                      onError={e => { e.currentTarget.style.display = 'none'; }}
                    />
                  </a>
                ) : null}
                {p.title && <div style={{ fontWeight: 600, fontSize: 14, marginBottom: 4 }}>{p.title}</div>}
                {p.type !== 'image' && (
                  <div style={{ fontSize: 12, color: 'var(--text-secondary)', lineHeight: 1.4, maxHeight: 80, overflow: 'hidden' }}>
                    {(p.body || '').slice(0, 160)}
                    {(p.body || '').length > 160 && '…'}
                  </div>
                )}
                <div style={{ fontSize: 10, color: 'var(--text-muted)', marginTop: 8 }}>
                  {new Date(p.created_at).toLocaleDateString()} · {p.status}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {showVoiceModal && (
        <Modal onClose={() => setShowVoiceModal(false)} labelledBy="studio-voice-modal-title" style={{ maxWidth: 480 }}>
            <div className="modal-header">
              <h3 id="studio-voice-modal-title">{t('studio.brand_voice_new_title')}</h3>
              <button className="btn-icon" onClick={() => setShowVoiceModal(false)} aria-label={t('common.close')} title={t('common.close')}>✕</button>
            </div>
            <div className="modal-body">
              <FormField label={t('studio.brand_voice_name')}>
                <input className="form-input" value={voiceForm.name} onChange={e => setVoiceForm({ ...voiceForm, name: e.target.value })} placeholder={t('studio.brand_voice_name_placeholder')} autoFocus />
              </FormField>
              <FormField label={t('studio.brand_voice_tone')}>
                <input className="form-input" value={voiceForm.tone_words} onChange={e => setVoiceForm({ ...voiceForm, tone_words: e.target.value })} placeholder={t('studio.brand_voice_tone_placeholder')} />
              </FormField>
              <FormField label={t('studio.brand_voice_do')}>
                <input className="form-input" value={voiceForm.do_examples} onChange={e => setVoiceForm({ ...voiceForm, do_examples: e.target.value })} />
              </FormField>
              <FormField label={t('studio.brand_voice_dont')}>
                <input className="form-input" value={voiceForm.dont_examples} onChange={e => setVoiceForm({ ...voiceForm, dont_examples: e.target.value })} />
              </FormField>
              <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 13, cursor: 'pointer' }}>
                <input type="checkbox" checked={voiceForm.is_default} onChange={e => setVoiceForm({ ...voiceForm, is_default: e.target.checked })} />
                {t('studio.brand_voice_make_default')}
              </label>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowVoiceModal(false)}>{t('common.cancel')}</button>
              <button className="btn btn-primary" onClick={handleCreateVoice} disabled={!voiceForm.name.trim() || isSavingVoice}>
                {isSavingVoice ? '...' : t('studio.brand_voice_create')}
              </button>
            </div>
        </Modal>
      )}

      {showScheduleModal && (
        <Modal onClose={() => setShowScheduleModal(false)} labelledBy="studio-schedule-modal-title" style={{ maxWidth: 480 }}>
            <div className="modal-header">
              <h3 id="studio-schedule-modal-title">{t('studio.schedule_publish')}</h3>
              <button className="btn-icon" onClick={() => setShowScheduleModal(false)} aria-label={t('common.close')} title={t('common.close')}>✕</button>
            </div>
            <div className="modal-body">
              <p style={{ fontSize: 13, color: 'var(--text-secondary)', marginBottom: 12 }}>
                {t('studio.schedule_note')}
                <strong>{defaultPlatformsFor(outputFormat).join(', ')}</strong>
              </p>
              <FormField label={t('studio.scheduled_time')}>
                <input
                  type="datetime-local"
                  className="form-input"
                  value={scheduleAt}
                  onChange={e => setScheduleAt(e.target.value)}
                />
              </FormField>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowScheduleModal(false)}>{t('common.cancel')}</button>
              <button className="btn btn-primary" onClick={handleSchedule} disabled={!scheduleAt || scheduling}>
                {t('common.schedule')}
              </button>
            </div>
        </Modal>
      )}

      <style>{`
        @keyframes pulse {
          0%, 100% { opacity: 1; }
          50% { opacity: 0.4; }
        }
        .loading-pulse { animation: pulse 1.2s ease-in-out infinite; }
      `}</style>
    </div>
  );
}

function defaultPlatformsFor(format) {
  const map = {
    twitter: ['twitter'],
    linkedin: ['linkedin'],
    blog: ['linkedin', 'twitter'],
    email: [],
    caption: ['twitter', 'bluesky', 'threads'],
    'youtube-short': ['twitter', 'threads'],
    image: ['twitter', 'linkedin', 'pinterest', 'bluesky'],
  };
  return map[format] || ['twitter', 'linkedin'];
}
