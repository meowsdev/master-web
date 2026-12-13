'use client';

import { useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { HugeiconsIcon } from '@hugeicons/react';
import { Notification03Icon } from '@hugeicons/core-free-icons';
import { formatTaka } from '@/components/modals/place-order/format-taka';
import { adminDuesService } from '@/services/partner-wallet.service';
import { useOrderPanelStore } from '@/store/useOrderPanelStore';
import { User } from '@/types/auth.types';
import { ClientSidebarTop } from '../../ClientSidebarTop';
import { ChipRow } from '../../ChipRow';
import { SupportAvatar } from '../../support/SupportAvatar';
import { StaffSidebarHeader } from '../AdminProfileHeader';
<<<<<<< Updated upstream
import { bnNumber } from '../../partner/earnings/earnings-format';
=======
import { formatNumber } from '../../partner/earnings/earnings-format';
>>>>>>> Stashed changes

import { LoadingState } from '@/components/ui/BrandLoader';
/** The sidebar adds its own "All" chip first. */
const FILTERS = ['Reminder needed', 'Orders blocked'] as const;
const DUE_SUB_CHIPS = ['All', ...FILTERS].map((id) => ({ id, label: id }));
const primaryButton = 'h-[40px] cursor-pointer rounded-[10px] bg-primary px-[16px] text-[14px] font-semibold text-white hover:bg-primary/90 disabled:cursor-not-allowed disabled:bg-primary-disabled';

const errorMessage = (error: unknown) => {
  const message = (error as { response?: { data?: { message?: string | string[] } } })?.response?.data?.message;
  return (Array.isArray(message) ? message[0] : message) ?? 'The reminder could not be sent';
};

/** Not reminded yet, or not within the automatic interval. */
const needsReminder = (lastReminderAt: string | null, intervalDays: number) =>
  !lastReminderAt || Date.now() - new Date(lastReminderAt).getTime() > intervalDays * 24 * 60 * 60 * 1000;

/** "today", "yesterday", "3 days ago". */
const daysAgo = (iso: string) => {
  const days = Math.floor((Date.now() - new Date(iso).getTime()) / (24 * 60 * 60 * 1000));
  return days <= 0 ? 'today' : days === 1 ? 'yesterday' : `${formatNumber(days)} days ago`;
};

/*
 * Dues tab: every partner who owes the platform (their cash jobs' commission), largest first. A reminder goes
 * into the partner's Support chat (it stays, unread) and pops up in their open app with Pay Now. Send it to one
 * partner (the bell), or to everyone listed, with your own words if you like. A daily run also reminds anyone
 * not reminded for a few days. A row opens the partner's details.
 */
export function DuesSidebar({ user, onPartnerOpened, onOpenAuth }: { user: User; onPartnerOpened: () => void; onOpenAuth: () => void }) {
  const [searchQuery, setSearchQuery] = useState('');
  const [filter, setFilter] = useState<string>('All');
  return (
    <>
      <ClientSidebarTop
        isAuthenticated
        user={user}
        onOpenAuth={onOpenAuth}
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        onSearchFocus={() => {}}
        onSearchBlur={() => {}}
        activeFilterChip={filter}
        onSelectFilterChip={setFilter}
        categoryNames={[...FILTERS]}
        isSearchCollapsed={false}
        searchPlaceholder="Search by partner or number..."
        profileSlot={<StaffSidebarHeader user={user} />}
      />
      <DuesListBody userId={user.id} searchQuery={searchQuery} filter={filter} onPartnerOpened={() => onPartnerOpened()} />
    </>
  );
}

/** The dues query: also read by the partners' "Due" chip for its count. */
export const duesQueryKey = (userId: string) => ['admin-dues', userId];
export const useAdminDues = (userId: string, enabled = true) =>
  useQuery({ queryKey: duesQueryKey(userId), queryFn: adminDuesService.list, refetchInterval: 30000, enabled });

/** Sends a due reminder (Support chat + live alert) and refreshes the dues; used by the list and the chat's + menu. */
export function useDueReminder(userId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: adminDuesService.remind,
    onSuccess: (result) => {
      void queryClient.invalidateQueries({ queryKey: duesQueryKey(userId) });
      toast.success(`A reminder was sent to ${formatNumber(result.sent)} people`);
    },
    onError: (error) => toast.error(errorMessage(error)),
  });
}
/**
 * The dues list itself (total, reminders, one row per partner who owes), under any header: the old Dues tab, and the
 * partners' "Due" chip on the Support page (owner, 2026-12-07). With no 'filter' it shows its own sub-filters
<<<<<<< Updated upstream
 * (রিমাইন্ডার দরকার, অর্ডার বন্ধ) as a chip row of its own.
=======
 * (Reminder needed, Orders blocked) as a chip row of its own.
>>>>>>> Stashed changes
 */
export function DuesListBody({
  userId,
  searchQuery,
  filter: outerFilter,
  onPartnerOpened,
  summaryOnly = false,
}: {
  userId: string;
  searchQuery: string;
  filter?: string;
  onPartnerOpened?: (row: { userId: string; name: string; profilePhoto: string | null }) => void;
  summaryOnly?: boolean;
}) {
  const queryClient = useQueryClient();
  const openPanel = useOrderPanelStore((state) => state.open);
  const openMemberId = useOrderPanelStore((state) => (state.kind === 'adminMember' ? state.orderId : null));
  const { data, isLoading, isError } = useAdminDues(userId);
  const [innerFilter, setInnerFilter] = useState<string>('All');
  const filter = outerFilter ?? innerFilter;
  const [isComposing, setIsComposing] = useState(false);
  const [message, setMessage] = useState('');

  const remind = useMutation({
    mutationFn: adminDuesService.remind,
    onSuccess: (result) => {
      void queryClient.invalidateQueries({ queryKey: duesQueryKey(userId) });
      toast.success(`A reminder was sent to ${formatNumber(result.sent)} people`);
    },
    onError: (error) => toast.error(errorMessage(error)),
  });

  const intervalDays = data?.reminderIntervalDays ?? 3;

  const visible = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    return (data?.partners ?? [])
<<<<<<< Updated upstream
      .filter((row) => (filter === 'All' ? true : filter === 'অর্ডার বন্ধ' ? row.isBlocked : needsReminder(row.lastReminderAt, intervalDays)))
=======
      .filter((row) => (filter === 'All' ? true : filter === 'Orders blocked' ? row.isBlocked : needsReminder(row.lastReminderAt, intervalDays)))
>>>>>>> Stashed changes
      .filter((row) => !query || `${row.name} ${row.mobileNumber}`.toLowerCase().includes(query));
  }, [data, filter, searchQuery, intervalDays]);
  const visibleDue = visible.reduce((sum, row) => sum + row.dueAmount, 0);

  const sendToVisible = () =>
    remind.mutate(
      { partnerIds: visible.map((row) => row.partnerId), ...(message.trim() ? { message: message.trim() } : {}) },
      {
        onSuccess: () => {
          setIsComposing(false);
          setMessage('');
        },
      },
    );

  return (
      <div className={summaryOnly ? '' : 'min-h-0 flex-1 overflow-y-auto px-[16px] pb-[8px]'}>
        {outerFilter === undefined && !summaryOnly && (
          <ChipRow label="Due filter" chips={DUE_SUB_CHIPS} activeId={innerFilter} onSelect={setInnerFilter} rowClassName="pb-[6px] pt-[2px]" />
        )}
        {isLoading && <LoadingState />}
        {isError && <p className="p-[16px] text-center text-[14px] font-medium text-[#d64545]">The due list could not be loaded.</p>}

        {data && (
          <div className="mb-[8px] mt-[4px] rounded-[14px] bg-[#fdecec] p-[14px]">
            <p className="text-[13px] font-semibold text-ink">Total owed</p>
            <p className="text-[24px] font-semibold tracking-[-0.5px] text-[#d64545]">{formatTaka(data.totalDue)}</p>
            <p className="text-[12px] font-medium text-ink">
              Owed by {formatNumber(data.count)} partners ·{' '}
              {data.isAutoReminderOn ? `A reminder goes out by itself every ${formatNumber(intervalDays)} days (at 10am)` : 'Automatic reminders are off'}
            </p>

            {!isComposing ? (
              <button type="button" disabled={visible.length === 0 || remind.isPending} onClick={() => setIsComposing(true)} className={`${primaryButton} mt-[10px]`}>
                {filter === 'All' && !searchQuery ? 'Send everyone a reminder' : `Remind the ${formatNumber(visible.length)} shown`}
              </button>
            ) : (
              <div className="mt-[10px]">
                <textarea
                  value={message}
                  onChange={(event) => setMessage(event.target.value)}
                  maxLength={500}
                  rows={3}
                  placeholder="You can write your own words (optional). Left empty, the standard message goes out. The amount owed is added by itself."
                  className="w-full rounded-[8px] border border-line bg-white p-[10px] text-[14px] font-medium text-ink outline-none focus:border-primary"
                  aria-label="Reminder message"
                />
                <p className="mt-[4px] text-[12px] font-medium text-muted">
                  {formatNumber(visible.length)} people · {formatTaka(visibleDue)} in total · it goes to their support chat, and they see it at once if the app is open.
                </p>
                <div className="mt-[8px] flex gap-[8px]">
                  <button type="button" disabled={remind.isPending} onClick={sendToVisible} className={primaryButton}>
                    {remind.isPending ? 'Sending...' : 'Send'}
                  </button>
                  <button type="button" onClick={() => setIsComposing(false)} className="h-[40px] cursor-pointer rounded-[10px] border border-chip bg-white px-[16px] text-[14px] font-semibold text-ink hover:bg-surface">
                    Discard
                  </button>
                </div>
              </div>
            )}
          </div>
        )}

        {!summaryOnly && data && visible.length === 0 && <p className="p-[24px] text-center text-[14px] font-medium text-muted">{data.count === 0 ? 'No partner owes anything.' : 'Nobody matches this filter.'}</p>}

        {!summaryOnly && visible.map((row) => (
          <div key={row.partnerId} className={`flex items-center gap-[8px] rounded-[12px] p-[10px] transition-colors hover:bg-surface ${openMemberId === row.userId ? 'bg-surface' : ''}`}>
            <button
              type="button"
              onClick={() => {
                openPanel(row.userId, 'adminMember');
                onPartnerOpened?.({ userId: row.userId, name: row.name, profilePhoto: row.profilePhoto ?? null });
              }}
              className="flex min-w-0 flex-1 cursor-pointer items-center gap-[12px] text-left"
            >
              <SupportAvatar name={row.name} photo={row.profilePhoto} />
              <span className="flex min-w-0 flex-1 flex-col gap-[2px]">
                <span className="flex items-center justify-between gap-[8px]">
                  <span className="truncate text-[15px] font-semibold tracking-[-0.3px] text-ink">{row.name}</span>
                  <span className="shrink-0 text-[15px] font-semibold text-[#d64545]">{formatTaka(row.dueAmount)}</span>
                </span>
                <span className="truncate text-[12px] font-medium text-muted">
                  {row.mobileNumber}
                  {row.isBlocked && ' · orders blocked'}
                </span>
                <span className="truncate text-[12px] font-medium text-muted">
                  {row.lastReminderAt
                    ? `Last reminder ${daysAgo(row.lastReminderAt)}${row.lastReminderWasAutomatic ? ' (automatic)' : ''} · ${formatNumber(row.reminderCount)} times in all`
                    : 'No reminder has gone out yet'}
                </span>
              </span>
            </button>
            <button
              type="button"
              disabled={remind.isPending}
              onClick={() => remind.mutate({ partnerIds: [row.partnerId] })}
<<<<<<< Updated upstream
              title="রিমাইন্ডার পাঠান"
              aria-label={`${row.name}-কে রিমাইন্ডার পাঠান`}
=======
              title="Send a reminder"
              aria-label={`Send ${row.name} a reminder`}
>>>>>>> Stashed changes
              className="flex size-[40px] shrink-0 cursor-pointer items-center justify-center rounded-full text-primary hover:bg-secondary disabled:cursor-not-allowed disabled:opacity-60"
            >
              <HugeiconsIcon icon={Notification03Icon} size={20} />
            </button>
          </div>
        ))}
      </div>
  );
}
