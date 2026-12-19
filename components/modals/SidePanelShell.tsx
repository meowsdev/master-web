'use client';

import { HugeiconsIcon } from '@hugeicons/react';
import { useT } from '@/lib/i18n';
import { Cancel01Icon } from '@hugeicons/core-free-icons';
import { ReactNode, useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { AppStoreBadge, GooglePlayBadge } from '@/components/super-app/StoreBadges';
import {
  HEADER_BAR_HEIGHT_CLASS,
  SIDE_PANEL_BLOCKING_OVERLAY_CLASS,
  SIDE_PANEL_CLASS,
  SIDE_PANEL_OVERLAY_CLASS,
} from '@/components/modals/side-panel';
import { useRegisterSidePanel } from '@/store/useSidePanelPresence';

interface SidePanelShellProps {
  /** The panel's heading. A node (a Skeleton) while the name is still coming from the server. */
  title: ReactNode;
  /** Omit to make the panel impossible to dismiss (sign-up not finished yet). */
  onClose?: () => void;
  children: ReactNode;
  /**
   * false (default): everything outside the panel keeps working (AGENTS.md §9).
   * true: clicks outside are caught, so a half-filled sign-up can't be abandoned.
   */
  blockOutside?: boolean;
  /** The App Store / Google Play badges at the bottom: only on the public panels (sign-in, service info), not on work panels. */
  showStoreBadges?: boolean;
  /**
   * true: another panel opening does not close this one. For a panel whose closing is an answer (the "pay now?"
   * reminder): being pushed aside is not the client saying no, and it must not be taken for one (owner, 2026-12-18).
   */
  stayOpenForOthers?: boolean;
  /** Lighter text after the title, e.g. "( 3 Options available)". */
  titleNote?: string;
  /** Pinned under the scrolling body, e.g. the Tap to Schedule button. */
  footer?: ReactNode;
  /** Pinned to the header's right edge, e.g. the profile's Log out. */
  headerAction?: ReactNode;
}

const PANEL_OPENED_EVENT = 'side-panel-opened';
let lastPanelId = 0;

/**
 * Only one right-hand panel at a time: a panel that opens tells the others, and each closes itself through its own
 * onClose (so whatever opened it, a rail icon or the panel store, is told too). Panels never open inside each other,
 * only in place of one another. Not closed this way: a panel that cannot be closed (unfinished sign-up) and one that
 * blocks the screen (sign-in), since nothing can be clicked past them.
 */
function useOnlyOnePanelOpen(onClose: (() => void) | undefined, blockOutside: boolean, stayOpenForOthers: boolean) {
  const onCloseRef = useRef(onClose);
  useEffect(() => {
    onCloseRef.current = onClose;
  }, [onClose]);
  const isProtected = blockOutside || stayOpenForOthers || !onClose;

  useEffect(() => {
    const id = ++lastPanelId;
    // Told before listening, so the panel does not close itself.
    window.dispatchEvent(new CustomEvent<number>(PANEL_OPENED_EVENT, { detail: id }));
    if (isProtected) return;
    const closeForNewer = (event: Event) => {
      if ((event as CustomEvent<number>).detail !== id) onCloseRef.current?.();
    };
    window.addEventListener(PANEL_OPENED_EVENT, closeForNewer);
    return () => window.removeEventListener(PANEL_OPENED_EVENT, closeForNewer);
  }, [isProtected]);
}

/*
 * The right-hand panel frame shared by the sign-in and service-details panels
 * (Figma: 570px wide, 65px header with ✕ + title, store badges at the bottom of the public panels).
 * There is no click-outside-to-close: only the ✕ closes it.
 */
export function SidePanelShell({ title, onClose, children, blockOutside = false, showStoreBadges = false, stayOpenForOthers = false, titleNote, footer, headerAction }: SidePanelShellProps) {
  /* Every side panel's header passes through here, so its title translates for the whole app in one place. */
  const t = useT();
  useOnlyOnePanelOpen(onClose, blockOutside, stayOpenForOthers);
  // The middle canvas makes room beside any open panel (MainCanvasArea); a blocking one also holds back the
  // panels that open by themselves, so it is never covered.
  useRegisterSidePanel(blockOutside);
  const panel = (
    <div className={blockOutside ? SIDE_PANEL_BLOCKING_OVERLAY_CLASS : SIDE_PANEL_OVERLAY_CLASS}>
      <aside
        role="dialog"
        aria-label={typeof title === 'string' ? t(title) : undefined}
        className={`auth-drawer-slide-in flex h-full ${SIDE_PANEL_CLASS} flex-col border-l border-line bg-white`}
        style={{ fontFamily: 'var(--font-brand)' }}
      >
        <header className={`flex ${HEADER_BAR_HEIGHT_CLASS} shrink-0 items-center gap-[12px] border-b border-line p-[20px]`}>
          {onClose && (
            <button type="button" onClick={onClose} aria-label={t('Close')} className="flex size-[32px] cursor-pointer items-center justify-center rounded-full text-ink transition-colors hover:bg-surface">
              <HugeiconsIcon icon={Cancel01Icon} size={22} strokeWidth={1.8} />
            </button>
          )}
          <h3 className="truncate text-[18px] font-semibold tracking-[-0.36px] text-ink">
            {typeof title === 'string' ? t(title) : title}
            {titleNote && <span className="font-normal text-muted"> {t(titleNote)}</span>}
          </h3>
          {headerAction && <div className="ml-auto shrink-0">{headerAction}</div>}
        </header>

        <div className="flex flex-1 flex-col justify-between gap-[32px] overflow-y-auto p-[20px]">
          <div>{children}</div>

          {/* Side by side on every width: the pair shrinks rather than stacking (owner, 2026-12-19). */}
          {showStoreBadges && (
            <div className="flex items-start justify-end gap-[12px] md:gap-[23px]">
              <AppStoreBadge />
              <GooglePlayBadge />
            </div>
          )}
        </div>
        {/* Pinned below the scrolling body: scrolling never hides it. */}
        {footer && <div className="shrink-0 border-t border-line bg-white px-[20px] pb-[20px] pt-[14px] shadow-[0_-8px_20px_rgba(32,41,57,0.05)]">{footer}</div>}
      </aside>
    </div>
  );
  // Drawn at the top of the page (document.body), not where it was opened: a panel opened from the rail or the list
  // would otherwise sit inside their layer, under the middle area, which rises above them (z-[25]) and keeps a
  // transparent 570px strip for the panel while one is open. The panel showed but every click and scroll went to the
  // middle; on phones the middle covers the screen, so it did not show at all.
  return typeof document === 'undefined' ? panel : createPortal(panel, document.body);
}
