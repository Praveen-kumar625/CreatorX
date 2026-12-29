/* Author: Praveen Kumar Jayswal */
import React, { useState, useCallback, useMemo, useRef, useEffect, createContext, useContext } from 'react';

const ToastContext = createContext();

export function useToast() {
  return useContext(ToastContext);
}

const MAX_TOASTS = 5;

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);
  const timersRef = useRef(new Map());

  const dismissToast = useCallback((id) => {
    const timer = timersRef.current.get(id);
    if (timer) { clearTimeout(timer); timersRef.current.delete(id); }
    setToasts(prev => prev.filter(t => t.id !== id));
  }, []);

  // No timer may outlive the provider (setState on an unmounted tree).
  useEffect(() => () => {
    for (const timer of timersRef.current.values()) clearTimeout(timer);
    timersRef.current.clear();
  }, []);

  const addToast = useCallback((message, type = 'info', duration = 4000) => {
    const id = Date.now() + Math.random();
    setToasts(prev => {
      // Cap the stack: a burst of errors must not bury the page (or the
      // live region) under dozens of toasts. Oldest drops first.
      const next = [...prev, { id, message, type }];
      const dropped = next.slice(0, Math.max(0, next.length - MAX_TOASTS));
      for (const d of dropped) {
        const timer = timersRef.current.get(d.id);
        if (timer) { clearTimeout(timer); timersRef.current.delete(d.id); }
      }
      return next.slice(-MAX_TOASTS);
    });
    if (duration > 0) {
      timersRef.current.set(id, setTimeout(() => dismissToast(id), duration));
    }
  }, [dismissToast]);

  // useMemo, not useCallback — this is a memoized object of functions, not a
  // function itself (useCallback's first argument must be a function).
  const toast = useMemo(() => ({
    success: (msg, dur) => addToast(msg, 'success', dur),
    error: (msg, dur) => addToast(msg, 'error', dur ?? 6000),
    info: (msg, dur) => addToast(msg, 'info', dur),
    warning: (msg, dur) => addToast(msg, 'warning', dur),
  }), [addToast]);

  // Make toast callable directly: toast.success(), toast.error() etc
  const value = toast;

  return (
    <ToastContext.Provider value={value}>
      {children}
      <div
        style={{
          position: 'fixed', bottom: '24px', right: '24px', zIndex: 9999,
          display: 'flex', flexDirection: 'column-reverse', gap: '8px', maxWidth: 'min(400px, calc(100vw - 32px))',
        }}>
        {/* Errors interrupt (assertive); everything else is polite. One
            mixed region announced failures as politely as successes. */}
        <div role="status" aria-live="polite" style={{ display: 'contents' }}>
          {toasts.filter(t => t.type !== 'error').map(t => (
            <ToastItem key={t.id} toast={t} onDismiss={() => dismissToast(t.id)} />
          ))}
        </div>
        {/* No permanently-mounted empty role=alert region: it pollutes
            alert queries/announcements. The error item itself carries
            role="alert" (implicitly assertive) when inserted. */}
        {toasts.filter(t => t.type === 'error').map(t => (
          <ToastItem key={t.id} toast={t} onDismiss={() => dismissToast(t.id)} />
        ))}
      </div>
    </ToastContext.Provider>
  );
}

const TOAST_STYLES = {
  success: { bg: 'var(--success-bg)', border: 'rgba(0,210,160,0.3)', color: 'var(--success)', icon: '✓' },
  error: { bg: 'var(--danger-bg)', border: 'rgba(255,107,107,0.3)', color: 'var(--danger)', icon: '✕' },
  warning: { bg: 'var(--warning-bg)', border: 'rgba(253,203,110,0.3)', color: 'var(--warning)', icon: '!' },
  info: { bg: 'var(--info-bg)', border: 'rgba(116,185,255,0.3)', color: 'var(--info)', icon: 'i' },
};

function ToastItem({ toast, onDismiss }) {
  const s = TOAST_STYLES[toast.type] || TOAST_STYLES.info;
  return (
    <div
      role={toast.type === 'error' ? 'alert' : undefined}
      style={{
        background: 'var(--bg-secondary)', border: `1px solid ${s.border}`,
        borderLeft: `3px solid ${s.color}`, borderRadius: '8px',
        padding: '12px 16px', display: 'flex', alignItems: 'flex-start', gap: '10px',
        animation: 'fadeIn 0.2s ease', boxShadow: '0 4px 20px rgba(0,0,0,0.3)',
        fontSize: '13px', color: 'var(--text-primary)', lineHeight: '1.4',
      }}
    >
      <span style={{
        width: '20px', height: '20px', borderRadius: '50%', background: s.bg,
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        fontSize: '11px', fontWeight: '700', color: s.color, flexShrink: 0,
      }}>
        {s.icon}
      </span>
      <span style={{ flex: 1 }}>{toast.message}</span>
      <button
        type="button"
        onClick={onDismiss}
        aria-label="Dismiss notification"
        style={{
          background: 'none', border: 'none', cursor: 'pointer', padding: '2px 4px',
          color: 'var(--text-muted)', fontSize: '13px', lineHeight: 1, flexShrink: 0,
        }}
      >
        <span aria-hidden="true">✕</span>
      </button>
    </div>
  );
}
