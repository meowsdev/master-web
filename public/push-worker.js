/*
 * The one piece of this site that runs with every tab closed.
 *
 * A page can only show a notification while it is open; close the tab and its code is gone. A service worker is
 * different: the browser keeps it registered and wakes it on its own when a push arrives, so the notification
 * appears with the site closed, and even with the browser's last window shut (owner, 2026-12-19).
 *
 * Deliberately small, and nothing else: no caching, no offline page, no intercepting of requests. It shows what
 * the server sent and opens the site when it is clicked. Keeping it to that is what makes it safe to add to a
 * live app -- a service worker that cached pages could serve an old app to real clients for weeks.
 *
 * Written as plain JavaScript in `public/` on purpose: a service worker has to be served from the site's root to
 * be allowed to act for the whole site, and Next.js serves this folder exactly as it is.
 */

// A new worker takes over at once instead of waiting for every tab to close.
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (event) => event.waitUntil(self.clients.claim()));

self.addEventListener('push', (event) => {
  let news = {};
  try {
    news = event.data ? event.data.json() : {};
  } catch {
    // Not our shape: still show something rather than nothing.
  }
  const title = news.title || 'supeer';
  event.waitUntil(
    self.registration.showNotification(title, {
      body: news.body || '',
      // The same tag replaces the older notification instead of stacking a second one, so twenty messages in
      // one chat stay one line.
      tag: news.tag || 'supeer',
      renotify: Boolean(news.tag),
      icon: '/brand/icon.png',
      badge: '/brand/icon.png',
      data: { url: news.url || '/' },
    }),
  );
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const url = (event.notification.data && event.notification.data.url) || '/';
  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((windows) => {
      // Already open somewhere: bring that window forward rather than opening the app a second time.
      for (const window of windows) {
        if (window.url.includes(self.location.origin) && 'focus' in window) return window.focus();
      }
      return self.clients.openWindow(url);
    }),
  );
});
