try{localStorage.getItem('__creatorx_probe')}catch(e){const m=new Map();Object.defineProperty(window,'localStorage',{value:{getItem:k=>m.has(k)?m.get(k):null,setItem:(k,v)=>m.set(k,String(v)),removeItem:k=>m.delete(k),clear:()=>m.clear()}});}
/* Author: Praveen Kumar Jayswal */
import React from 'react';
import ReactDOM from 'react-dom/client';
import { HashRouter, Routes, Route } from 'react-router-dom';
import { AuthProvider } from './AuthContext';
import App from './App';
import './index.css';
import * as sentry from './sentry';

// Boot Sentry as early as possible. Without VITE_SENTRY_DSN this is a
// no-op so dev / preview stays unaffected.
sentry.init();

// Deep-link repair: the app uses HashRouter, so a plain path such as
// /campaigns or /login (typed, bookmarked, or shared without the #)
// would silently render the landing page instead of the requested
// page — every page looked broken. Rewrite the path into the hash
// route before React mounts so every main page opens directly.
(function rewritePathToHashRoute() {
  const { pathname, search, hash } = window.location;
  if (hash) return;
  // Sub-path hosting: strip the baked Vite base ("/CreatorX/") before
  // treating the rest as a route, and keep it in the rewritten URL —
  // otherwise /CreatorX/campaigns became /#/CreatorX/campaigns (404).
  const base = (import.meta.env.BASE_URL || '/').replace(/\/+$/, '');
  let path = pathname.replace(/\/+$/, '');
  if (base && (path === base || path.startsWith(`${base}/`))) {
    path = path.slice(base.length);
  }
  if (!path || path === '/index.html') return;
  window.history.replaceState(null, '', `${base}/#${path}${search}`);
})();

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <HashRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
      <AuthProvider>
        <Routes>
          <Route path="/*" element={<App />} />
        </Routes>
      </AuthProvider>
    </HashRouter>
  </React.StrictMode>
);

// Successful boot: once React has painted over the static fallback in
// index.html, clear the watchdog's one-time reload flag. Without this, a
// flag set by an earlier failed load would stay for the whole tab session
// and a later failure would skip its automatic retry. The fallback check
// keeps the flag in place if the render never replaced the loading screen.
requestAnimationFrame(() => {
  requestAnimationFrame(() => {
    if (document.querySelector('#root .boot-fallback')) return;
    try { sessionStorage.removeItem('bootRetry'); } catch { /* storage unavailable */ }
  });
});
