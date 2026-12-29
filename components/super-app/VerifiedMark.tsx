import Image from 'next/image';

/*
 * The brand "completed" mark: a thin circled tick (public/welcome/checkmark-circle-complite.svg), beside every
 * count of completed orders -- the client's header, a service row, a completed order's status.
 *
 * It was the dark filled badge of public/chat-list/verify-icon.svg until the owner replaced it (2026-12-29); the
 * old file is still there, used by nothing.
 */
export function VerifiedMark({ size = 20 }: { size?: number }) {
  return <Image src="/welcome/checkmark-circle-complite.svg" alt="" width={size} height={size} className="shrink-0" />;
}
