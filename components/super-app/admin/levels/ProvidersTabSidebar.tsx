'use client';

import type { User } from '@/types/auth.types';
import { SupportDirectorySidebar } from '../../support/SupportDirectorySidebar';

/*
 * The providers tab of the staff rail: only the support chat with every provider (and applicants), with its chips
 * (Verification request, Unverified, Active...).
 *
 * Owner, 2026-12-07: the "লেভেল" view (targets, order distribution rules, manual levels) is hidden from the app. Levels
 * keep working on the server exactly as saved in the database (the monthly calculation, the saved targets and
 * distribution rules); nobody changes them from here. The provider terms moved to their own rail icon. LevelsSidebar
 * stays in the code, unused, so it can come back.
 */
export function ProvidersTabSidebar({ user, onOpened, onOpenAuth }: { user: User; onOpened: () => void; onOpenAuth: () => void }) {
  return <SupportDirectorySidebar user={user} role="PROVIDER" onMemberOpened={onOpened} onOpenAuth={onOpenAuth} />;
}
