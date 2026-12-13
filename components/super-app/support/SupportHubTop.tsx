'use client';

import { useSupportUnreadForStaff } from '@/hooks/useSupportChat';
import { SupportMemberRole } from '@/types/support-chat.types';
import { UnderlineTabs } from '../UnderlineTabs';

const ROLE_TABS: ReadonlyArray<{ id: SupportMemberRole; label: string }> = [
<<<<<<< Updated upstream
  { id: 'CLIENT', label: 'ক্লায়েন্ট' },
  { id: 'PARTNER', label: 'পার্টনার' },
  { id: 'SPECIALIST', label: 'স্পেশালিস্ট' },
=======
  { id: 'CLIENT', label: 'Client' },
  { id: 'PARTNER', label: 'Partner' },
  { id: 'SPECIALIST', label: 'Specialist' },
>>>>>>> Stashed changes
];

/*
 * The top of staff's one Support page (owner, 2026-12-07: one rail icon instead of three): the three lists as
 * full-width tabs. The search and the chips of the chosen list come below, unchanged. "Message everyone" is a rail
 * icon above the profile photo.
 */
export function SupportHubTop({ userId, role, onSelectRole }: { userId: string; role: SupportMemberRole; onSelectRole: (role: SupportMemberRole) => void }) {
  const { data: unread } = useSupportUnreadForStaff(userId, true);
  const tabs = ROLE_TABS.map((tab) => {
    const count = unread?.[tab.id] ?? 0;
    return count > 0 ? { ...tab, label: `${tab.label} (${count > 99 ? '99+' : count})` } : tab;
  });

  return (
    <div className="shrink-0">
      <UnderlineTabs label="Support" tabs={tabs} activeId={role} onSelect={onSelectRole} />
    </div>
  );
}
