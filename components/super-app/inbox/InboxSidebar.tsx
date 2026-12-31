'use client';

import { useState } from 'react';
import { useInboxThreads } from '@/hooks/useInbox';
import { User } from '@/types/auth.types';
import type { InboxThread } from '@/types/inbox.types';
import { ClientSidebarTop } from '../ClientSidebarTop';
import { UnderlineTabs } from '../UnderlineTabs';
import { ChipRow } from '../ChipRow';
import { SidebarEmpty, SidebarLoading, SidebarScroll } from '../SidebarList';
import { InboxThreadRow } from './InboxThreadRow';
import { PartnerDirectory } from './PartnerDirectory';
import { useT } from '@/lib/i18n';

/** Which of the two lists a client is looking at. The other roles have only the first. */
type InboxSide = 'MINE' | 'PARTNERS';

/**
 * What the thread list is narrowed to (owner, 2026-12-31). These are the two questions anyone with a list of
 * chats actually asks — what is new, and what is waiting on me — and **"Needs reply" is for the two sides of a
 * thread only**: staff are neither, so every message in the system would count as waiting on them.
 */
type ThreadFilter = 'ALL' | 'UNREAD' | 'REPLY';

const THREAD_FILTERS: ReadonlyArray<{ id: ThreadFilter; label: string }> = [
  { id: 'ALL', label: 'All' },
  { id: 'UNREAD', label: 'Unread' },
  { id: 'REPLY', label: 'Needs reply' },
];

/**
 * The Inbox list, in the middle column like every other rail tab (owner, 2026-12-31).
 *
 * One component, three readings of it, because the rule here is one UI driven by permission, never a
 * screen per role:
 *
 * - **Client**: two tabs — their own threads, and the partner directory to start a new one. Only a
 *   client may start a thread; the backend answers anyone else with 403, so the hidden tab is the
 *   convenience, not the guard.
 * - **Partner / Specialist**: the list alone. They reply to what reaches them and cannot go looking
 *   for someone to message (owner's words: "সে সেটা শুধু রিপ্লাই করতে পারবে").
 * - **Staff**: every thread in the system, to monitor. Named "client → partner" because staff are
 *   neither side of it, and read-only — the canvas gives them no message box.
 */
export function InboxSidebar({
  user,
  isStaff,
  canFindPartners,
  selectedThreadId,
  onOpenThread,
  onOpenAuth,
  profileSlot,
}: {
  user: User;
  isStaff: boolean;
  /** Only a client: the directory tab. */
  canFindPartners: boolean;
  selectedThreadId: string | null;
  onOpenThread: (conversationId: string) => void;
  onOpenAuth: () => void;
  profileSlot?: React.ReactNode;
}) {
  const t = useT();
  const [side, setSide] = useState<InboxSide>('MINE');
  const [filter, setFilter] = useState<ThreadFilter>('ALL');
  const [search, setSearch] = useState('');
  const [categoryId, setCategoryId] = useState<string | undefined>();
  const [serviceId, setServiceId] = useState<string | undefined>();
  const { threads, isLoading } = useInboxThreads(true);

  const showDirectory = canFindPartners && side === 'PARTNERS';

  const needle = search.trim().toLowerCase();
  const matchesSearch = (thread: InboxThread) =>
    !needle ||
    `${thread.clientUser?.name ?? ''} ${thread.partnerUser?.name ?? ''} ${thread.lastMessage?.text ?? ''}`
      .toLowerCase()
      .includes(needle);

  /* "Needs reply": the last thing said came from the other side, so the ball is in the viewer's court. */
  const matchesFilter = (thread: InboxThread) =>
    filter === 'ALL' ||
    (filter === 'UNREAD'
      ? thread.unreadCount > 0
      : Boolean(thread.lastMessage) && thread.lastMessage?.senderId !== user.id);

  const shown = threads.filter((thread) => matchesSearch(thread) && matchesFilter(thread));

  /* Staff are neither side of a thread, so "Needs reply" would be every thread: they get the first two. */
  const chips = isStaff ? THREAD_FILTERS.filter((chip) => chip.id !== 'REPLY') : THREAD_FILTERS;

  const pickCategory = (id?: string) => {
    setCategoryId(id);
    // A service belongs to one category, so the picked one cannot survive the change.
    setServiceId(undefined);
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
        searchPlaceholder={showDirectory ? 'Search partners...' : 'Search messages...'}
        profileSlot={profileSlot}
        topSlot={
          canFindPartners ? (
            <UnderlineTabs
              label="Inbox"
              activeId={side}
              onSelect={setSide}
              tabs={[
                { id: 'MINE', label: t('My Inbox') },
                { id: 'PARTNERS', label: t('Find a Partner') },
              ]}
            />
          ) : undefined
        }
      />

      {showDirectory ? (
        <PartnerDirectory
          search={search}
          categoryId={categoryId}
          serviceId={serviceId}
          onPickCategory={pickCategory}
          onPickService={setServiceId}
          onOpened={(conversationId) => {
            setSide('MINE');
            onOpenThread(conversationId);
          }}
        />
      ) : (
        <>
          {/* The search above narrows by name and by what was said; these narrow by the state of the thread. */}
          <ChipRow
            label="Messages"
            chips={chips}
            activeId={filter}
            onSelect={setFilter}
            rowClassName="px-[16px] pb-[12px]"
          />
          <SidebarScroll>
            {isLoading && <SidebarLoading>{t('Loading messages...')}</SidebarLoading>}
            {!isLoading && shown.length === 0 && (
              <SidebarEmpty>
                {threads.length === 0
                  ? isStaff
                    ? t('No messages between clients and partners yet.')
                    : canFindPartners
                      ? t('No messages yet. Find a partner to start one.')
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
                onSelect={() => onOpenThread(thread.id)}
              />
            ))}
          </SidebarScroll>
        </>
      )}
    </>
  );
}
