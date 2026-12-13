import React from 'react'
import ReactDOM from 'react-dom/client'

import {
  QueryClientProvider,
} from '@tanstack/react-query'

import App from './App'
import '@/index.css'

import {
  AuthProvider,
} from '@/features/auth/AuthProvider'

import { queryClient } from '@/lib/query-client'

/*
  IMPORTANT

  Execute Mission Runtime once
  so debug helper is attached
  to window.
*/
if (import.meta.env.DEV) {
  void import('@/features/missions/services/missionRuntime')
}

/*
  In dev, a service worker left over from a previous `build`/`preview` keeps
  intercepting cross-origin WP/Supabase requests and failing with `no-response`,
  which the browser reports as misleading CORS errors. Unregister + clear caches
  so dev always talks to the network directly.
*/
if (import.meta.env.DEV && typeof navigator !== 'undefined' && 'serviceWorker' in navigator) {
  void navigator.serviceWorker.getRegistrations().then((registrations) => {
    for (const registration of registrations) void registration.unregister()
  })
  if ('caches' in window) {
    void caches.keys().then((keys) => {
      for (const key of keys) void caches.delete(key)
    })
  }
}

/*
  A deploy replaces the hashed chunks that the open tab still references.
  When a lazy route chunk then fails to load, Vite fires `vite:preloadError`
  and React Router has no screen to show. Reload once (guarded by a short
  window) so the tab picks up the new index.html instead of going blank.
*/
if (typeof window !== "undefined") {
  window.addEventListener("vite:preloadError", (event) => {
    event.preventDefault();
    const key = "voks:preload-reload-at";
    let lastReload = 0;
    try {
      lastReload = Number(window.sessionStorage.getItem(key) ?? "0");
    } catch {
      // sessionStorage can be unavailable (private mode); reload anyway.
    }
    if (Date.now() - lastReload < 10_000) return;
    try {
      window.sessionStorage.setItem(key, String(Date.now()));
    } catch {
      // Ignore storage errors.
    }
    window.location.reload();
  });
}

ReactDOM.createRoot(
  document.getElementById('root')!
).render(
  <React.StrictMode>
    <QueryClientProvider
      client={queryClient}
    >
      <AuthProvider>
        <App />
      </AuthProvider>
    </QueryClientProvider>
  </React.StrictMode>
)