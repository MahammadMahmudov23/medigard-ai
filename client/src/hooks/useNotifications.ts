import { useEffect } from 'react';
import { notificationsApi } from '../services/api';

const VAPID_PUBLIC_KEY = import.meta.env.VITE_VAPID_PUBLIC_KEY
  || 'BIoT6afYb4uKe6yWfXZwI-ezaCgEZZtfBeteeNi2V-zSeMqgnBG1IMrADTUm6wpydiKbg0iLholfhXgzhjhiE5g';

function urlBase64ToUint8Array(base64String: string): Uint8Array {
  const padding = '='.repeat((4 - base64String.length % 4) % 4);
  const base64 = (base64String + padding).replace(/-/g, '+').replace(/_/g, '/');
  const rawData = window.atob(base64);
  return Uint8Array.from([...rawData].map(char => char.charCodeAt(0)));
}

export function useNotifications(enabled: boolean) {
  useEffect(() => {
    if (!enabled || !('serviceWorker' in navigator) || !('PushManager' in window)) return;

    async function setup() {
      try {
        // SW already registered in main.tsx — just wait for it to be ready
        const reg = await navigator.serviceWorker.ready;
        const permission = await Notification.requestPermission();
        if (permission !== 'granted') return;

        const existing = await reg.pushManager.getSubscription();
        if (existing) return;

        const sub = await reg.pushManager.subscribe({
          userVisibleOnly: true,
          applicationServerKey: urlBase64ToUint8Array(VAPID_PUBLIC_KEY),
        });

        await notificationsApi.subscribe(sub.toJSON());
      } catch {
        // Notifications not available in this environment
      }
    }

    setup();
  }, [enabled]);
}
