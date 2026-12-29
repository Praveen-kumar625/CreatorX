/* Author: Praveen Kumar Jayswal */
import React, { createContext, useContext, useState, useEffect, useCallback, useRef } from 'react';
import { api } from './api/client';
import { useAuth } from './AuthContext';

// Exported so tests can mock the provider value (see CampaignContext usage
// in OnboardingTour.test.jsx). Production code should keep importing
// `useCampaign` instead.
export const CampaignContext = createContext(null);

const STORAGE_KEY = 'CreatorX_campaign';

// localStorage can throw (private mode, blocked storage) — a preference
// must never crash the app shell.
function readStoredCampaignId() {
  try { return localStorage.getItem(STORAGE_KEY) || ''; } catch { return ''; }
}
function storeCampaignId(id) {
  try {
    if (id) localStorage.setItem(STORAGE_KEY, id);
    else localStorage.removeItem(STORAGE_KEY);
  } catch { /* private mode */ }
}

export function CampaignProvider({ children }) {
  const { user } = useAuth();
  const [campaigns, setCampaigns] = useState([]);
  const [selectedCampaignId, setSelectedCampaignId] = useState(readStoredCampaignId);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  // Sequence guard: a slow fetch for a previous user/session must not
  // overwrite the current one (logout → login as someone else).
  const seqRef = useRef(0);
  const selectedRef = useRef(selectedCampaignId);
  selectedRef.current = selectedCampaignId;

  const selectCampaign = useCallback((id) => {
    setSelectedCampaignId(id);
    storeCampaignId(id);
  }, []);

  const load = useCallback(async () => {
    const seq = ++seqRef.current;
    setLoading(true);
    try {
      const data = await api.getCampaigns();
      if (seq !== seqRef.current) return null;
      const list = Array.isArray(data) ? data : [];
      setCampaigns(list);
      setError(null);
      if (!selectedRef.current || !list.find(c => c.id === selectedRef.current)) {
        const fallback = list.find(c => c.id === 'hakko-q1-all') || list[0];
        if (fallback) selectCampaign(fallback.id);
      }
      return list;
    } catch (e) {
      if (seq !== seqRef.current) return null;
      // Surface, don't swallow: an empty list from a failed load looked
      // exactly like "no campaigns yet" and misrouted the home redirect.
      setError(e);
      return null;
    } finally {
      if (seq === seqRef.current) setLoading(false);
    }
  }, [selectCampaign]);

  useEffect(() => {
    if (!user) {
      seqRef.current++;
      setCampaigns([]);
      setError(null);
      setLoading(false);
      return;
    }
    load();
  }, [user, load]);

  const refreshCampaigns = useCallback(async () => {
    const list = await load();
    return list || [];
  }, [load]);

  const selectedCampaign = campaigns.find(c => c.id === selectedCampaignId) || null;

  return (
    <CampaignContext.Provider value={{
      campaigns, selectedCampaignId, selectedCampaign,
      selectCampaign, refreshCampaigns, loading, error,
    }}>
      {children}
    </CampaignContext.Provider>
  );
}

export function useCampaign() {
  const ctx = useContext(CampaignContext);
  if (!ctx) throw new Error('useCampaign must be used within CampaignProvider');
  return ctx;
}
