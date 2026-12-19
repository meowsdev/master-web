

import { useT } from '@/lib/i18n';/*
 * Is this person connected right now?
 *
 * Green (#38C792, the brand primary, solid: a dot never wears the gradient): their app or page is open and
 * their data or wifi is working, so a notification reaches them. Grey: it does not, and the only way to them is
 * an SMS (owner, 2026-12-19).
 *
 * It sits on the corner of their picture, where a presence dot is read without being looked for. It answers a
 * different question from the verification tick beside the name: the tick says who they are, the dot says whether
 * they are there. The tick fades at 30% when they have logged out altogether (MemberVerifyTick).
 */
export function PresenceDot({ isOnline, size = 12 }: { isOnline: boolean; size?: number }) {
  const t = useT();
  return (
    <span
      title={isOnline ? t('Online now') : t('Offline, reach them by SMS')}
      style={{ width: size, height: size }}
      className={`block rounded-full border border-white ${isOnline ? 'bg-primary' : 'bg-faint'}`}
    />
  );
}
