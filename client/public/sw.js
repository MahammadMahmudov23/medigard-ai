const CACHE_VERSION = 'v3';
const CACHE_STATIC = `medigard-static-${CACHE_VERSION}`;
const CACHE_PAGES  = `medigard-pages-${CACHE_VERSION}`;

const PRECACHE = [
  '/',
  '/offline.html',
  '/manifest.json',
  '/icons/icon-192.png',
  '/icons/icon-512.png',
  '/icons/apple-touch-icon.png',
  '/icons/badge-72.png',
];

// ── Install: precache shell ────────────────────────────────────────────────
self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_STATIC)
      .then(cache => cache.addAll(PRECACHE))
      .then(() => self.skipWaiting())
  );
});

// ── Activate: prune old caches ─────────────────────────────────────────────
self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then(keys =>
      Promise.all(
        keys
          .filter(k => k.startsWith('medigard-') && !k.endsWith(CACHE_VERSION))
          .map(k => caches.delete(k))
      )
    ).then(() => self.clients.claim())
  );
});

// ── Fetch: network-first for API, stale-while-revalidate for assets ────────
self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;

  const url = new URL(request.url);

  // Never intercept API or external requests
  if (url.pathname.startsWith('/api/') || url.origin !== self.location.origin) return;

  // For HTML navigation requests: network → cache → offline.html
  if (request.mode === 'navigate') {
    event.respondWith(
      fetch(request)
        .then(res => {
          if (res.ok) {
            caches.open(CACHE_PAGES).then(c => c.put(request, res.clone()));
          }
          return res;
        })
        .catch(async () => {
          const cached = await caches.match(request) || await caches.match('/');
          return cached || caches.match('/offline.html');
        })
    );
    return;
  }

  // For static assets (JS, CSS, images): stale-while-revalidate
  event.respondWith(
    caches.match(request).then(cached => {
      const network = fetch(request).then(res => {
        if (res.ok) {
          caches.open(CACHE_STATIC).then(c => c.put(request, res.clone()));
        }
        return res;
      }).catch(() => cached);
      return cached || network;
    })
  );
});

// ── Push notifications ──────────────────────────────────────────────────────
self.addEventListener('push', (event) => {
  if (!event.data) return;

  let data;
  try { data = event.data.json(); }
  catch { data = { title: 'MediGuard AI', body: event.data.text() }; }

  event.waitUntil(
    self.registration.showNotification(data.title || 'MediGuard AI', {
      body: data.body || 'Time to take your medication',
      icon: '/icons/icon-192.png',
      badge: '/icons/badge-72.png',
      vibrate: [200, 100, 200, 100, 200],
      tag: data.tag || 'medigard-reminder',
      renotify: true,
      requireInteraction: false,
      silent: false,
      data: { url: data.url || '/', doseId: data.doseId },
      actions: [
        { action: 'take',    title: '✅ Mark Taken' },
        { action: 'snooze',  title: '⏰ Snooze 15m' },
        { action: 'dismiss', title: 'Dismiss' },
      ],
    })
  );
});

// ── Notification click ──────────────────────────────────────────────────────
self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const { action } = event;
  const { url, doseId } = event.notification.data || {};

  if (action === 'snooze') {
    // Re-show notification after 15 minutes
    event.waitUntil(
      new Promise(resolve => {
        setTimeout(() => {
          self.registration.showNotification('⏰ Snoozed Reminder', {
            body: event.notification.body,
            icon: '/icons/icon-192.png',
            badge: '/icons/badge-72.png',
            vibrate: [200, 100, 200],
            tag: 'medigard-snoozed',
            data: { url, doseId },
            actions: [
              { action: 'take',    title: '✅ Mark Taken' },
              { action: 'dismiss', title: 'Dismiss' },
            ],
          });
          resolve();
        }, 15 * 60 * 1000);
      })
    );
    return;
  }

  const targetUrl = action === 'take' && doseId
    ? `/?take=${doseId}`
    : (url || '/');

  event.waitUntil(
    clients.matchAll({ type: 'window', includeUncontrolled: true }).then(clientList => {
      // Focus existing window if open
      for (const client of clientList) {
        if (client.url.includes(self.location.origin) && 'focus' in client) {
          client.navigate(targetUrl);
          return client.focus();
        }
      }
      // Open new window
      return clients.openWindow(targetUrl);
    })
  );
});

// ── Background sync (graceful no-op if not supported) ──────────────────────
self.addEventListener('sync', (event) => {
  if (event.tag === 'sync-doses') {
    // Handled by the app when it comes online
  }
});
