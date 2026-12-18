import { createRoot } from "react-dom/client";
import "./index.css";

// Self-hosted fonts (SIL Open Font License) — no third-party font CDN.
import "@fontsource-variable/inter";
import "@fontsource/ibm-plex-sans-arabic/400.css";
import "@fontsource/ibm-plex-sans-arabic/500.css";
import "@fontsource/ibm-plex-sans-arabic/600.css";
import "@fontsource/ibm-plex-sans-arabic/700.css";

import { getAuthRedirectTarget } from "@/lib/auth-flow";
import { registerSW } from "virtual:pwa-register";

const wait = (ms: number) => new Promise((resolve) => window.setTimeout(resolve, ms));

/**
 * supabase-js uses the Web Locks API to coordinate refresh-token rotation across
 * tabs. Safari (before 15.4) and some in-app browsers lack it, which caused
 * "Auth session missing" races — so we polyfill it with a localStorage lease.
 */
const ensureAuthLockManager = () => {
  if ('locks' in navigator) return;

  const ownerPrefix = `${Date.now()}:${Math.random().toString(36).slice(2)}`;
  let counter = 0;

  Object.defineProperty(navigator, 'locks', {
    configurable: true,
    value: {
      async request(name: string, optionsOrCallback: LockOptions | LockGrantedCallback<unknown>, callback?: LockGrantedCallback<unknown>) {
        const options = typeof optionsOrCallback === 'function' ? {} : optionsOrCallback;
        const cb = (typeof optionsOrCallback === 'function' ? optionsOrCallback : callback) as LockGrantedCallback<unknown>;
        const key = `navaar-auth-lock:${name}`;
        const owner = `${ownerPrefix}:${counter++}`;
        const ttl = 15000;

        while (true) {
          if (options.signal?.aborted) throw new DOMException('Lock request aborted', 'AbortError');
          const current = localStorage.getItem(key);
          const [expiresAt = '0'] = current?.split(':') ?? [];
          if (!current || Number(expiresAt) < Date.now() || options.steal) {
            localStorage.setItem(key, `${Date.now() + ttl}:${owner}`);
            if (localStorage.getItem(key)?.endsWith(owner)) break;
          }
          if (options.ifAvailable) return cb(null);
          await wait(75);
        }

        try {
          return await cb({ name, mode: options.mode ?? 'exclusive' } as Lock);
        } finally {
          if (localStorage.getItem(key)?.endsWith(owner)) localStorage.removeItem(key);
        }
      },
      async query() {
        return { held: [], pending: [] };
      },
    } satisfies Pick<LockManager, 'request' | 'query'>,
  });
};

ensureAuthLockManager();

// Native LockManager: `steal` is only honoured for names containing "susi" in some
// browser builds, so route supabase's steal requests through a plain exclusive lock.
if (!('__navaarAuthLockPatched' in window)) {
  Object.defineProperty(window, '__navaarAuthLockPatched', { value: true });
  const originalRequest = navigator.locks.request.bind(navigator.locks);
  navigator.locks.request = ((name: string, optionsOrCallback: LockOptions | LockGrantedCallback<unknown>, callback?: LockGrantedCallback<unknown>) => {
    const options = typeof optionsOrCallback === 'function' ? undefined : optionsOrCallback;
    const cb = typeof optionsOrCallback === 'function' ? optionsOrCallback : callback;
    if (name.includes('supabase') && options?.steal) {
      return originalRequest(name, { mode: options.mode ?? 'exclusive' }, cb as LockGrantedCallback<unknown>);
    }
    return typeof optionsOrCallback === 'function'
      ? originalRequest(name, optionsOrCallback)
      : originalRequest(name, optionsOrCallback, callback as LockGrantedCallback<unknown>);
  }) as LockManager['request'];
}

// Auth links (invites, recovery, OAuth callbacks) may land on "/" with tokens in the
// URL — move to the page that knows how to consume them before React mounts.
(() => {
  const target = getAuthRedirectTarget(window.location);
  if (target && window.location.pathname !== target) {
    window.history.replaceState(null, "", target + window.location.search + window.location.hash);
  }
})();

// Service worker: offline app shell + web push (see src/sw.ts).
if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    registerSW({ immediate: true });
  });
}

import("./App.tsx").then(({ default: App }) => {
  createRoot(document.getElementById("root")!).render(<App />);
});
