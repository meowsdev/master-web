'use client';

import { ReactNode, useSyncExternalStore } from 'react';
import { useT } from '@/lib/i18n';
import { createPortal } from 'react-dom';

/** The layer inside the middle area (MainCanvasArea) that dialogs of the middle open in. */
export const CANVAS_OVERLAY_ROOT_ID = 'canvas-overlay-root';

const subscribe = () => () => {};
const findRoot = () => document.getElementById(CANVAS_OVERLAY_ROOT_ID);
const noRootOnServer = () => null;

/*
 * A dialog of the middle area (a call, "coming soon"): its dimmed backdrop covers only the middle, between the left
 * lists and the right-hand panel, which stay as they are. Where the middle area is not on screen it falls back to the
 * whole window.
 */
export function CanvasDialog({ children, backdropClassName = 'bg-black/40', label }: { children: ReactNode; backdropClassName?: string; label?: string }) {
  const t = useT();
  const root = useSyncExternalStore(subscribe, findRoot, noRootOnServer);
  const dialog = (
    <div role="presentation" aria-label={label ? t(label) : undefined} className={`pointer-events-auto ${root ? 'absolute' : 'fixed'} inset-0 z-50 flex items-center justify-center p-[16px] ${backdropClassName}`}>
      {children}
    </div>
  );
  return root ? createPortal(dialog, root) : dialog;
}
