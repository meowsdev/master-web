'use client';

import { ReactNode } from 'react';
import { PANEL_ICON_COLUMN_CLASS } from '@/components/super-app/PanelIconButton';
import { LanguageToggleButton } from '@/components/super-app/LanguageToggleButton';

/*
 * The sign-in panel's circle with the language switch in its top-right corner (owner, 2026-12-20).
 *
 * Reading the app in Bangla is not an account setting — the choice lives in this browser — so it must be on the
 * screen a visitor meets first, before they have a number to log in with. The same button in the same corner as the
 * profile panel's, so the one switch is in one remembered place whether you are signed in or not.
 */
export function AuthAvatarRow({ children }: { children: ReactNode }) {
  return (
    <div className="relative flex w-full justify-center">
      {children}
      <div className={`absolute right-0 top-0 ${PANEL_ICON_COLUMN_CLASS}`}>
        <LanguageToggleButton />
      </div>
    </div>
  );
}
