/* Author: Praveen Kumar Jayswal */
import React from 'react';
import { useCampaign } from '../CampaignContext';
import { useWorkspace } from '../WorkspaceContext';
import { useI18n } from '../i18n';

// Global banners for the two app-wide context loads. Both contexts already
// exposed `error`, but nothing rendered it: a failed workspace/campaign
// fetch looked exactly like "no workspaces / no campaigns" (empty switcher,
// empty campaign select, home redirect to Conductor). Rendered inside
// CampaignProvider (WorkspaceProvider is its ancestor in App).
function Banner({ title, error, onRetry, retryLabel }) {
  return (
    <div
      role="alert"
      data-testid="global-context-banner"
      style={{
        display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap',
        margin: '12px 16px 0', padding: '10px 14px',
        border: '1px solid var(--danger)', borderRadius: 'var(--radius)',
        background: 'var(--danger-bg)', color: 'var(--text-primary)', fontSize: 13,
      }}
    >
      <strong>{title}</strong>
      {error?.message && <span style={{ color: 'var(--text-secondary)' }}>{error.message}</span>}
      {typeof onRetry === 'function' && (
        <button type="button" className="btn btn-secondary btn-sm" onClick={onRetry} style={{ marginLeft: 'auto' }}>
          {retryLabel}
        </button>
      )}
    </div>
  );
}

export default function GlobalContextBanners() {
  const { t } = useI18n();
  const { error: workspaceError, refresh: refreshWorkspaces } = useWorkspace();
  const { error: campaignError, refreshCampaigns } = useCampaign();
  if (!workspaceError && !campaignError) return null;
  return (
    <>
      {workspaceError && (
        <Banner title={t('common.workspace_load_failed')} error={workspaceError} onRetry={refreshWorkspaces} retryLabel={t('common.retry')} />
      )}
      {campaignError && (
        <Banner title={t('common.campaigns_load_failed')} error={campaignError} onRetry={refreshCampaigns} retryLabel={t('common.retry')} />
      )}
    </>
  );
}
