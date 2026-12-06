import type { CSSProperties } from 'react';

/*
 * A grey pulsing block: the place of something still coming from the server. Used instead of built-in default
 * pictures or wording (owner's rule, 2026-12-06): nothing old shows while data loads, only this, until the real thing.
 * Give it the size and shape of what it stands for through className (e.g. "size-[44px] rounded-full").
 */
export function Skeleton({ className = '', style }: { className?: string; style?: CSSProperties }) {
  return <span aria-hidden style={style} className={`block animate-pulse bg-line ${className}`} />;
}
