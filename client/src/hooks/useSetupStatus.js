/* Author: Praveen Kumar Jayswal */
import { useCallback, useEffect, useRef, useState } from 'react';
import { auth } from '../api/client';

// Setup state must never be guessed. The old code initialised
// setupRequired=false and silently swallowed fetch errors, so on a cold
// (sleeping) server the "Create admin account" button simply never
// appeared, and on a fast one it flickered in late. This hook keeps an
// explicit unknown -> loading -> ready/error state and retries with
// backoff, which covers free-tier cold starts.
export default function useSetupStatus() {
  const [state, setState] = useState({ status: 'loading', setupRequired: false, registrationOpen: false });
  const alive = useRef(true);

  const load = useCallback(async () => {
    setState(s => ({ ...s, status: 'loading' }));
    let delay = 800;
    for (let attempt = 0; attempt < 6; attempt++) {
      try {
        const d = await auth.setupStatus();
        if (!alive.current) return;
        setState({ status: 'ready', setupRequired: !!d.setupRequired, registrationOpen: !!d.registrationOpen });
        return;
      } catch {
        if (attempt === 5) break;
        await new Promise(r => setTimeout(r, delay));
        delay = Math.min(delay * 2, 8000);
        if (!alive.current) return;
      }
    }
    if (alive.current) setState(s => ({ ...s, status: 'error' }));
  }, []);

  useEffect(() => {
    alive.current = true;
    load();
    return () => { alive.current = false; };
  }, [load]);

  return { ...state, retry: load };
}
