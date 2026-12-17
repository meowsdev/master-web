import Image from 'next/image';

interface MemberVerifyTickProps {
  /** The number is verified by OTP. Nothing is shown without it. */
  isVerified?: boolean;
  /** Paid verification (premium), switched on by an admin once the payment is in. */
  isPayVerified?: boolean;
  size?: number;
}

/*
 * The tick beside a person's name, wherever their name is shown (owner, 2026-12-17):
 * - OTP verified only: the black tick (public/avatars/otp-verify.svg);
 * - OTP verified and paid: the blue tick (public/avatars/pay-verify.svg);
 * - neither: nothing at all. A paid account whose number is not verified stays without a tick, so the tick always
 *   means the number is real.
 */
export function MemberVerifyTick({ isVerified, isPayVerified, size = 16 }: MemberVerifyTickProps) {
  if (!isVerified) return null;
  const isPaid = Boolean(isPayVerified);
  const label = isPaid ? 'Paid verified' : 'Number verified';
  return (
    <Image
      src={isPaid ? '/avatars/pay-verify.svg' : '/avatars/otp-verify.svg'}
      alt={label}
      title={label}
      width={size}
      height={size}
      className="shrink-0"
    />
  );
}
