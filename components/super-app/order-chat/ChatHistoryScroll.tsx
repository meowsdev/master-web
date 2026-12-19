'use client';

import { ReactNode, useEffect, useLayoutEffect, useRef } from 'react';
import { useT } from '@/lib/i18n';
import { BrandLoader } from '@/components/ui/BrandLoader';

/** Older messages start loading this far from the top, so they are usually there before the reader gets to them. */
const LOAD_OLDER_WITHIN_PX = 600;
/** Closer than this to the bottom counts as "at the bottom": a new message then scrolls into view. */
const AT_BOTTOM_WITHIN_PX = 150;

/*
 * A chat's scrolling history, like WhatsApp or Messenger: it opens at the newest message; scrolling up loads older
 * ones a page at a time without the view jumping; a new message at the bottom scrolls into view when the reader is
 * at the bottom (or sent it). Used by every chat (order chats of every role, the Support chat).
 */
export function ChatHistoryScroll({ firstKey, lastKey, lastIsMine, hasOlder, isLoadingOlder, onLoadOlder, className, children }: {
  /** Key of the top item: when it changes and the bottom did not, older items were added above. */
  firstKey: string | undefined;
  /** Key of the bottom item: when it changes, something new arrived. */
  lastKey: string | undefined;
  /** The new bottom item is my own (I sent it): always scroll to it. */
  lastIsMine?: boolean;
  hasOlder: boolean;
  isLoadingOlder: boolean;
  onLoadOlder: () => void;
  className: string;
  children: ReactNode;
}) {
  const t = useT();
  const ref = useRef<HTMLDivElement>(null);
  // What the box looked like at the last render or scroll, to keep the view still when older items come in above.
  const seen = useRef({ firstKey, lastKey, scrollTop: 0, scrollHeight: 0, wasAtBottom: true, hasScrolled: false });

  const remember = () => {
    const box = ref.current;
    if (!box) return;
    seen.current.scrollTop = box.scrollTop;
    seen.current.scrollHeight = box.scrollHeight;
    seen.current.wasAtBottom = box.scrollHeight - box.scrollTop - box.clientHeight <= AT_BOTTOM_WITHIN_PX;
  };

  const loadOlderIfNear = () => {
    const box = ref.current;
    if (!box || !hasOlder || isLoadingOlder) return;
    if (box.scrollTop <= LOAD_OLDER_WITHIN_PX) onLoadOlder();
  };

  useLayoutEffect(() => {
    const box = ref.current;
    if (!box) return;
    const before = seen.current;
    if (!before.hasScrolled && lastKey) {
      // First content: open at the newest message, at once.
      box.scrollTop = box.scrollHeight;
      seen.current.hasScrolled = true;
    } else if (lastKey !== before.lastKey) {
      // Something new at the bottom.
      if (before.wasAtBottom || lastIsMine) box.scrollTo({ top: box.scrollHeight, behavior: 'smooth' });
    } else if (firstKey !== before.firstKey) {
      // Older items above: keep what the reader was looking at exactly where it was.
      box.scrollTop = before.scrollTop + (box.scrollHeight - before.scrollHeight);
    }
    seen.current.firstKey = firstKey;
    seen.current.lastKey = lastKey;
    remember();
  });

  // After each page: still near the top (or the page does not fill the box yet)? Keep loading.
  useEffect(loadOlderIfNear);

  return (
    <div
      ref={ref}
      onScroll={() => {
        remember();
        loadOlderIfNear();
      }}
      className={`relative ${className}`}
    >
      {/* Laid over the top, so showing it never moves the messages. */}
      {isLoadingOlder && (
        <div className="pointer-events-none absolute inset-x-0 top-[8px] z-10 flex justify-center" aria-label={t('Loading earlier messages')}>
          <BrandLoader size={24} />
        </div>
      )}
      {children}
    </div>
  );
}
