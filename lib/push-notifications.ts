import { pushService } from '@/services/push.service';

/*
 * Turning on notifications that arrive with the site closed.
 *
 * Three things have to line up, and any of them can be missing: the browser must support service workers and
 * push at all (older Safari does not), the person must have allowed notifications, and the server must have its
 * VAPID keys set. If one is missing this quietly does nothing — the app's own in-page alerts are unaffected.
 */

/** The server's key arrives as url-safe text; the browser wants the same bytes. */
function keyBytes(base64: string): ArrayBuffer {
  const padded = (base64 + '='.repeat((4 - (base64.length % 4)) % 4))
    .replace(/-/g, '+')
    .replace(/_/g, '/');
  const binary = atob(padded);
  const bytes = new Uint8Array(new ArrayBuffer(binary.length));
  for (let index = 0; index < binary.length; index += 1)
    bytes[index] = binary.charCodeAt(index);
  return bytes.buffer;
}

const supported = () =>
  typeof window !== 'undefined' &&
  'serviceWorker' in navigator &&
  'PushManager' in window &&
  typeof Notification !== 'undefined';

/** The address already saved on this page load, so a second click does not post it again. */
let savedEndpoint: string | null = null;

/**
 * Asks the browser for an address and gives it to the server. Safe to call as often as you like: it returns at
 * once unless something has actually changed.
 */
export async function enablePushNotifications(): Promise<void> {
  if (!supported() || Notification.permission !== 'granted') return;
  try {
    const publicKey = await pushService.publicKey();
    if (!publicKey) return; // Push is off on this server: do not register a worker that can never be used.

    await navigator.serviceWorker.register('/push-worker.js');
    // Waits for the worker to be running: asking a worker that is still installing for an address fails.
    const registration = await navigator.serviceWorker.ready;
    const existing = await registration.pushManager.getSubscription();
    const subscription =
      existing ??
      (await registration.pushManager.subscribe({
        // Without this the browser would allow pushes nobody sees, which Chrome refuses outright.
        userVisibleOnly: true,
        applicationServerKey: keyBytes(publicKey),
      }));

    if (subscription.endpoint === savedEndpoint) return;
    const keys = subscription.toJSON().keys;
    if (!keys?.p256dh || !keys?.auth) return;
    await pushService.subscribe({
      endpoint: subscription.endpoint,
      p256dh: keys.p256dh,
      auth: keys.auth,
    });
    savedEndpoint = subscription.endpoint;
  } catch {
    // A blocked permission, a private window, no network: the in-page alerts still work, so this stays quiet.
  }
}

/** On logging out: this browser stops being notified, so the next person on it hears nothing of this account. */
export async function disablePushNotifications(): Promise<void> {
  savedEndpoint = null;
  if (!supported()) return;
  try {
    // No argument: the worker registered for this page. (A script name is not a scope, and would match none.)
    const registration = await navigator.serviceWorker.getRegistration();
    const subscription = await registration?.pushManager.getSubscription();
    if (!subscription) return;
    // The server first: once the browser has forgotten the address we can no longer name it.
    await pushService.unsubscribe(subscription.endpoint).catch(() => undefined);
    await subscription.unsubscribe();
  } catch {
    // Nothing to undo that matters: the server deletes an address its push server calls dead anyway.
  }
}
