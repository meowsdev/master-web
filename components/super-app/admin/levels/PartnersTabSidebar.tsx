'use client';

import type { User } from '@/types/auth.types';
import { SupportDirectorySidebar } from '../../support/SupportDirectorySidebar';

/*
 * The partners tab of the staff rail: only the support chat with every partner (and applicants), with its chips
 * (Verification request, Unverified, Active...).
 *
<<<<<<< Updated upstream
 * Owner, 2026-12-07: the "লেভেল" view (targets, order distribution rules, manual levels) is hidden from the app. Levels
=======
 * Owner, 2026-12-07: the "Level" view (targets, order distribution rules, manual levels) is hidden from the app. Levels
>>>>>>> Stashed changes
 * keep working on the server exactly as saved in the database (the monthly calculation, the saved targets and
 * distribution rules); nobody changes them from here. The partner terms moved to their own rail icon. LevelsSidebar
 * stays in the code, unused, so it can come back.
 */
export function PartnersTabSidebar({ user, onOpened, onOpenAuth }: { user: User; onOpened: () => void; onOpenAuth: () => void }) {
  return <SupportDirectorySidebar user={user} role="PARTNER" onMemberOpened={onOpened} onOpenAuth={onOpenAuth} />;
}
