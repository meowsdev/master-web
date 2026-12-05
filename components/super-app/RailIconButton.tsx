'use client';

import { ReactNode } from 'react';
import { HugeiconsIcon, IconSvgElement } from '@hugeicons/react';

/**
 * The rail's own box. Wider screens: the 64px column on the left, logo on top, profile at the bottom. Phones: the same
 * icons as a bar along the bottom of the screen (like WhatsApp / Facebook), hidden while a chat is open so the message
 * box has the room; `hideOnPhone` says when.
 */
export const railContainerClass = (hideOnPhone: boolean) =>
  `z-20 order-last flex h-[60px] w-full shrink-0 select-none items-center justify-between gap-[8px] overflow-clip border-t border-line bg-surface px-[12px] pb-[env(safe-area-inset-bottom)] md:order-none md:h-full md:w-[64px] md:flex-col md:border-t-0 md:px-[8px] md:pb-[27px] ${
    hideOnPhone ? 'max-md:hidden' : ''
  }`;

/** The rail's group of tab icons: a row on phones (scrolling sideways when there are many), a column on wider screens. */
export const RAIL_GROUP_CLASS =
  'flex min-w-0 flex-1 items-center gap-[10px] overflow-x-auto [scrollbar-width:none] md:w-[40px] md:flex-none md:flex-col md:overflow-visible';

/** The logo bar on top of the rail: wider screens only (the phone's list header already shows the brand / profile). */
export const RAIL_LOGO_CLASS = 'hidden md:mb-[5px] md:flex md:shrink-0 md:items-center md:justify-center';

/**
 * The look of one rail icon (Hugeicons). Selected: the airy brand tint (`chip-soft`, yellow → mint → blue) in a circle
 * with a white border around it. Not selected: no circle, just the icon, which darkens on hover.
 */
export const railIconClass = (isActive: boolean) =>
  `relative flex size-[40px] shrink-0 cursor-pointer items-center justify-center rounded-full border-2 transition-all duration-200 disabled:cursor-not-allowed disabled:opacity-40 ${
    isActive ? 'border-white chip-soft text-ink shadow-[0_1px_4px_rgba(32,41,57,0.12)]' : 'border-transparent bg-transparent text-muted hover:text-ink'
  }`;

interface RailIconButtonProps {
  icon: IconSvgElement;
  label: string;
  isActive: boolean;
  onClick: () => void;
  disabled?: boolean;
  /** A dot or count drawn on the corner. */
  badge?: ReactNode;
}

/* One icon of the left rail, the same for every role. */
export function RailIconButton({ icon, label, isActive, onClick, disabled = false, badge }: RailIconButtonProps) {
  return (
    <button type="button" onClick={onClick} disabled={disabled} title={label} aria-label={label} aria-current={isActive ? 'page' : undefined} className={railIconClass(isActive)}>
      <HugeiconsIcon icon={icon} size={22} strokeWidth={isActive ? 2 : 1.7} />
      {badge}
    </button>
  );
}

/** Unread messages on a rail icon: a red-gradient count on its corner (the same look as unread in every chat list). */
export function RailUnreadBadge({ count }: { count: number }) {
  if (count <= 0) return null;
  return (
    <span aria-label={`${count} unread messages`} className="btn-warm absolute -right-[6px] -top-[4px] flex h-[18px] min-w-[18px] items-center justify-center rounded-full px-[4px] text-[11px] font-bold leading-none text-white ring-2 ring-surface">
      {count > 99 ? '99+' : count}
    </span>
  );
}
