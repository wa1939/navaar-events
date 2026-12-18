import { useCallback, useEffect, useState } from 'react';
import { supabase } from '@/integrations/supabase/client';

export type PushStatus =
  | 'unsupported'        // browser doesn't support push
  | 'ios-needs-install'  // iOS Safari, app not added to home screen
  | 'denied'             // user blocked notifications
  | 'enabled'            // subscribed
  | 'disabled';          // supported, not subscribed yet

function urlBase64ToUint8Array(base64String: string): Uint8Array {
  const padding = '='.repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, '+').replace(/_/g, '/');
  const raw = atob(base64);
  const arr = new Uint8Array(raw.length);
  for (let i = 0; i < raw.length; i++) arr[i] = raw.charCodeAt(i);
  return arr;
}

function arrayBufferToB64(buffer: ArrayBuffer | null): string {
  if (!buffer) return '';
  const bytes = new Uint8Array(buffer);
  let bin = '';
  for (let i = 0; i < bytes.byteLength; i++) bin += String.fromCharCode(bytes[i]);
  return btoa(bin);
}

function isIos(): boolean {
  const ua = navigator.userAgent || '';
  return /iPad|iPhone|iPod/.test(ua) && !(window as any).MSStream;
}

function isStandalone(): boolean {
  return (
    window.matchMedia?.('(display-mode: standalone)').matches ||
    (navigator as any).standalone === true
  );
}

function isInIframe(): boolean {
  try { return window.self !== window.top; } catch { return true; }
}

export function usePushNotifications() {
  const [status, setStatus] = useState<PushStatus>('disabled');
  const [busy, setBusy] = useState(false);

  const detect = useCallback(async () => {
    if (isInIframe()) {
      // Service workers are unreliable inside in-app browsers (Instagram, WhatsApp, etc.).
      setStatus('unsupported');
      return;
    }
    if (!('serviceWorker' in navigator) || !('PushManager' in window) || !('Notification' in window)) {
      if (isIos() && !isStandalone()) setStatus('ios-needs-install');
      else setStatus('unsupported');
      return;
    }
    if (isIos() && !isStandalone()) {
      setStatus('ios-needs-install');
      return;
    }
    if (Notification.permission === 'denied') {
      setStatus('denied');
      return;
    }
    try {
      const reg = await navigator.serviceWorker.getRegistration();
      const sub = await reg?.pushManager.getSubscription();
      setStatus(sub ? 'enabled' : 'disabled');
    } catch {
      setStatus('disabled');
    }
  }, []);

  useEffect(() => { detect(); }, [detect]);

  const enable = useCallback(async () => {
    setBusy(true);
    try {
      // Chrome Android requires the permission prompt to be opened directly from
      // the user's tap. Do this before any awaited work (SW registration/API calls).
      const perm = Notification.permission === 'granted'
        ? 'granted'
        : await Notification.requestPermission();
      if (perm !== 'granted') {
        setStatus(perm === 'denied' ? 'denied' : 'disabled');
        return false;
      }

      // Make sure SW is registered after permission is granted.
      let reg = await navigator.serviceWorker.getRegistration();
      if (!reg) reg = await navigator.serviceWorker.register('/sw.js');
      await navigator.serviceWorker.ready;

      // Get VAPID public key
      const { data: keyData, error: keyErr } = await supabase.functions.invoke('get-vapid-public-key');
      if (keyErr || !keyData?.publicKey) throw new Error('VAPID key unavailable');

      // Subscribe (or reuse existing)
      let sub = await reg.pushManager.getSubscription();
      if (!sub) {
        const appServerKey = urlBase64ToUint8Array(keyData.publicKey);
        sub = await reg.pushManager.subscribe({
          userVisibleOnly: true,
          applicationServerKey: appServerKey.buffer.slice(appServerKey.byteOffset, appServerKey.byteOffset + appServerKey.byteLength) as ArrayBuffer,
        });
      }

      const json = sub.toJSON() as any;
      const p256dh = json?.keys?.p256dh ?? arrayBufferToB64(sub.getKey('p256dh'));
      const auth = json?.keys?.auth ?? arrayBufferToB64(sub.getKey('auth'));

      const { error: saveErr } = await supabase.functions.invoke('save-push-subscription', {
        body: {
          endpoint: sub.endpoint,
          p256dh,
          auth_key: auth,
          user_agent: navigator.userAgent,
        },
      });
      if (saveErr) throw saveErr;

      setStatus('enabled');
      return true;
    } catch (e) {
      console.error('[push] enable failed', e);
      return false;
    } finally {
      setBusy(false);
    }
  }, []);

  const disable = useCallback(async () => {
    setBusy(true);
    try {
      const reg = await navigator.serviceWorker.getRegistration();
      const sub = await reg?.pushManager.getSubscription();
      if (sub) {
        await supabase.functions.invoke('save-push-subscription', {
          body: { endpoint: sub.endpoint, unsubscribe: true },
        }).catch(() => {});
        await sub.unsubscribe();
      }
      setStatus('disabled');
      return true;
    } catch (e) {
      console.error('[push] disable failed', e);
      return false;
    } finally {
      setBusy(false);
    }
  }, []);

  return { status, busy, enable, disable, refresh: detect, isIos: isIos(), isStandalone: isStandalone() };
}
