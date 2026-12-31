'use client';

import Image from 'next/image';
import { useT } from '@/lib/i18n';

interface MemberVerifyTickProps {
  /** The number is verified by OTP. Nothing is shown without it. */
  isVerified?: boolean;
  /** Paid verification (premium), switched on by an admin once the payment is in. */
  isPayVerified?: boolean;
  /**
   * Whether this person is still logged in. Left out (an older backend, or your own name) means yes: only an
   * explicit false fades the tick.
   */
  isLoggedIn?: boolean;
  size?: number;
}

/*
 * The tick beside a person's name, wherever their name is shown (owner, 2026-12-17):
 * - OTP verified only: the black tick (public/avatars/otp-verify.svg);
 * - OTP verified and paid: the blue tick (public/avatars/pay-verify.svg);
 * - neither: nothing at all. A paid account whose number is not verified stays without a tick, so the tick always
 *   means the number is real.
 *
 * Logged out, the same tick is shown at 30% (owner, 2026-12-19). It is the one mark already beside every name, so
 * dimming it says "this person has left the app" without adding a second thing to read: a message will not reach
 * them, an SMS will. The tooltip says it in words, because 30% of a tick is a hint, not a label.
 */
export function MemberVerifyTick({ isVerified, isPayVerified, isLoggedIn, size = 16 }: MemberVerifyTickProps) {
  const t = useT();
  if (!isVerified) return null;
  const isPaid = Boolean(isPayVerified);
  const isAway = isLoggedIn === false;
  const label = isPaid ? t('Paid verified') : t('Number verified');
  return (
    <Image
      src={isPaid ? '/avatars/pay-verify.svg' : '/avatars/otp-verify.svg'}
      alt={label}
      title={isAway ? `${label} · logged out, reach them by SMS` : label}
      width={size}
      height={size}
      className={`shrink-0${isAway ? ' opacity-30' : ''}`}
    />
  );
}
