'use client';

import { ReactNode } from 'react';
import { HEADER_BAR_HEIGHT_CLASS } from '@/components/modals/side-panel';

/*
 * The sidebar's top bar: the fixed header height and the divider line shared by the chat header and the right-hand
 * panel, so all three line up. CustomerSidebarTop draws this bar for every list tab; a tab that is not a list (the
 * earnings report) uses it directly, so its header looks exactly the same (owner, 2026-12-10).
 */
export function SidebarHeaderBar({ children }: { children: ReactNode }) {
  return (
    <div className="shrink-0 px-[16px]">
      <div className={`-mx-[16px] flex ${HEADER_BAR_HEIGHT_CLASS} shrink-0 flex-col justify-center border-b border-line px-[16px]`}>{children}</div>
    </div>
  );
}
