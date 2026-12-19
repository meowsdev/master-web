import { authService } from '@/services/auth.service';
import { endLocalSession } from '@/lib/auth-session';
import { disablePushNotifications } from '@/lib/push-notifications';
import { useAuthStore } from '@/store/useAuthStore';

/**
 * The only intentional way a session ends. The local wipe runs even if the
 * server call fails (offline), so the user is never stuck "half logged in".
 */
export async function logoutUser(): Promise<void> {
  const legacyRefreshToken = useAuthStore.getState().refreshToken ?? undefined;
  // First, so it still has a session to prove with: this browser stops being notified, otherwise the next
  // person on this computer would see this account's messages pop up.
  await disablePushNotifications();
  try {
    await authService.logout(legacyRefreshToken);
  } catch {
    // The server session may linger until its token expires or is revoked.
  } finally {
    endLocalSession({ broadcast: true, redirect: true });
  }
}
