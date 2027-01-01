'use client';

import { useState } from 'react';
import { useInboxThreads } from '@/hooks/useInbox';
import { User } from '@/types/auth.types';
import type { InboxThread } from '@/types/inbox.types';
import { ClientSidebarTop } from '../ClientSidebarTop';
import { SidebarEmpty, SidebarLoading, SidebarScroll } from '../SidebarList';
import { InboxThreadRow } from './InboxThreadRow';
import { useT } from '@/lib/i18n';

/**
 * The Inbox list, in the middle column like every other rail tab (owner, 2026-12-31).
 *
 * **The people they are talking to, and nothing else** (owner, 2027-01-01): no tabs and no filter chips, only
 * the threads, narrowed by the search. Looking for somebody new happens on the services list, where the
 * Partners toggle sits beside the Home & Field / Digital tabs.
 *
 * One component, three readings of it, because the rule here is one UI driven by permission, never a screen
 * per role:
 *
 * - **Client**: their own threads. A row opens that partner's page first (`onOpenPartner`), the same rule the
 *   directory follows -- read who somebody is, and start the chat from their page.
 * - **Partner / Specialist**: the same list. They reply to what reaches them and cannot go looking for
 *   someone to message (owner's words: "সে সেটা শুধু রিপ্লাই করতে পারবে"). Their rows are clients, who have no
 *   such page, so those open the chat.
 * - **Staff**: every thread in the system, to monitor, and read-only in the canvas.
 */
export function InboxSidebar({
  user,
  isStaff,
  readsPartnerPage,
  selectedThreadId,
  onOpenThread,
  onOpenPartner,
  onOpenAuth,
  profileSlot,
}: {
  user: User;
  isStaff: boolean;
  /** Only a client: a row opens the partner's page instead of the chat. */
  readsPartnerPage: boolean;
  selectedThreadId: string | null;
  onOpenThread: (conversationId: string) => void;
  onOpenPartner: (userId: string) => void;
  onOpenAuth: () => void;
  profileSlot?: React.ReactNode;
}) {
  const t = useT();
  const [search, setSearch] = useState('');
  const { threads, isLoading } = useInboxThreads(true);

  const needle = search.trim().toLowerCase();
  const matchesSearch = (thread: InboxThread) =>
    !needle ||
    `${thread.clientUser?.name ?? ''} ${thread.partnerUser?.name ?? ''} ${thread.lastMessage?.text ?? ''}`
      .toLowerCase()
      .includes(needle);

  const shown = threads.filter(matchesSearch);

  const openRow = (thread: InboxThread) => {
    const partnerId = thread.partnerUser?.id;
    if (readsPartnerPage && partnerId) onOpenPartner(partnerId);
    else onOpenThread(thread.id);
  };

  return (
    <>
      <ClientSidebarTop
        isAuthenticated
        user={user}
        onOpenAuth={onOpenAuth}
        searchQuery={search}
        onSearchChange={setSearch}
        onSearchFocus={() => {}}
        onSearchBlur={() => {}}
        activeFilterChip=""
        onSelectFilterChip={() => {}}
        categoryNames={[]}
        hideChips
        isSearchCollapsed={false}
        searchPlaceholder="Search messages..."
        profileSlot={profileSlot}
      />

      <SidebarScroll>
        {isLoading && <SidebarLoading>{t('Loading messages...')}</SidebarLoading>}
        {!isLoading && shown.length === 0 && (
          <SidebarEmpty>
            {threads.length === 0
              ? isStaff
                ? t('No messages between clients and partners yet.')
                : readsPartnerPage
                  ? t('No messages yet. Order from a partner to start one.')
                  : t('No messages yet.')
              : t('No messages match.')}
          </SidebarEmpty>
        )}
        {shown.map((thread) => (
          <InboxThreadRow
            key={thread.id}
            thread={thread}
            viewerId={user.id}
            isStaff={isStaff}
            isSelected={thread.id === selectedThreadId}
            onSelect={() => openRow(thread)}
          />
        ))}
      </SidebarScroll>
    </>
  );
}
