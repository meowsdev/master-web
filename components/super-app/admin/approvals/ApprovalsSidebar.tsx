'use client';

import { ReactNode, useMemo, useState } from 'react';
import { formatTaka } from '@/components/modals/place-order/format-taka';
import { useAdminPendingRequests } from '@/hooks/useAdminRequests';
import { PendingRequest, PendingRequestType } from '@/services/admin-requests.service';
import { selectOpenOrderId, useOrderHistoryStore } from '@/store/useOrderHistoryStore';
import { useOrderPanelStore } from '@/store/useOrderPanelStore';
import { User } from '@/types/auth.types';
import { CustomerSidebarTop } from '../../CustomerSidebarTop';
import { SupportAvatar } from '../../support/SupportAvatar';
import { StaffSidebarHeader } from '../AdminProfileHeader';

import { LoadingState } from '@/components/ui/BrandLoader';
const TYPE_LABEL: Record<PendingRequestType, string> = {
  COMPLETED: 'কাজ শেষ',
  HOLD: 'Hold',
  CANCELLED: 'Cancel',
  EXPENSE: 'খরচ',
};
const TYPE_CLASS: Record<PendingRequestType, string> = {
  COMPLETED: 'bg-secondary/60 text-ink',
  HOLD: 'bg-[#fff4e5] text-[#b7791f]',
  CANCELLED: 'bg-[#fdecec] text-[#d64545]',
  EXPENSE: 'bg-surface text-ink',
};
const TYPES: PendingRequestType[] = ['COMPLETED', 'HOLD', 'CANCELLED', 'EXPENSE'];
/** The sidebar adds its own "All" chip first. */
const FILTERS = TYPES.map((type) => TYPE_LABEL[type]);

const ROLE_LABEL: Record<string, string> = { PROVIDER: 'Provider', TECHNICIAN: 'Technician', ADMIN: 'Admin' };

const shortTime = (iso: string) =>
  new Date(iso).toLocaleString('bn-BD-u-nu-latn', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' });

/*
 * Admin's requests (the "রিকোয়েস্ট" tab of All orders since 2026-12-07, formerly the rail's "অনুমোদন"): every Work Complete, Hold and Cancel request and every cost claim that waits for an
 * admin, oldest first, one chip per kind. A row opens its order with the review panel on the right, where it is
 * approved or rejected.
 */
export function ApprovalsSidebar({ user, onOpened, onOpenAuth, topSlot, profileSlot }: { user: User; onOpened: () => void; onOpenAuth: () => void; topSlot?: ReactNode; profileSlot?: ReactNode }) {
  const { data: requests = [], isLoading, isError } = useAdminPendingRequests(user.id);
  const selectOrder = useOrderHistoryStore((state) => state.select);
  const openOrderId = useOrderHistoryStore(selectOpenOrderId(user.id));
  const openPanel = useOrderPanelStore((state) => state.open);
  const [searchQuery, setSearchQuery] = useState('');
  const [filter, setFilter] = useState('All');

  const chipCounts = useMemo(() => {
    const counts: Record<string, number> = { All: requests.length };
    for (const type of TYPES) counts[TYPE_LABEL[type]] = requests.filter((request) => request.type === type).length;
    return counts;
  }, [requests]);

  const visible = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    return requests
      .filter((request) => filter === 'All' || TYPE_LABEL[request.type] === filter)
      .filter((request) => !query || `${request.referenceCode} ${request.requestedByName ?? ''} ${request.serviceName ?? ''}`.toLowerCase().includes(query));
  }, [requests, filter, searchQuery]);

  const open = (request: PendingRequest) => {
    selectOrder(user.id, request.orderId);
    openPanel(request.orderId, request.type === 'EXPENSE' ? 'expenseReview' : 'statusRequestReview');
    onOpened();
  };

  return (
    <>
      <CustomerSidebarTop
        isAuthenticated
        user={user}
        onOpenAuth={onOpenAuth}
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        onSearchFocus={() => {}}
        onSearchBlur={() => {}}
        activeFilterChip={filter}
        onSelectFilterChip={setFilter}
        categoryNames={FILTERS}
        chipCounts={chipCounts}
        isSearchCollapsed={false}
        searchPlaceholder="অর্ডার নম্বর বা নাম দিয়ে খুঁজুন..."
        topSlot={topSlot}
        profileSlot={profileSlot ?? <StaffSidebarHeader user={user} />}
      />

      <div className="min-h-0 flex-1 overflow-y-auto px-[16px] pb-[8px]">
        {isLoading && <LoadingState />}
        {isError && <p className="p-[16px] text-center text-[14px] font-medium text-[#d64545]">লোড করা যায়নি।</p>}
        {!isLoading && !isError && visible.length === 0 && (
          <p className="p-[24px] text-center text-[14px] font-medium text-muted">{requests.length === 0 ? 'অনুমোদনের অপেক্ষায় কিছু নেই।' : 'কিছু মেলেনি।'}</p>
        )}
        {visible.map((request) => {
          const name = request.requestedByName || 'Provider';
          const who = [name, request.requestedByRole ? ROLE_LABEL[request.requestedByRole] : null].filter(Boolean).join(' · ');
          return (
            <button
              key={`${request.type}-${request.id}`}
              type="button"
              onClick={() => open(request)}
              className={`flex w-full cursor-pointer items-center gap-[12px] rounded-[12px] p-[10px] text-left transition-colors hover:bg-surface ${openOrderId === request.orderId ? 'bg-surface' : ''}`}
            >
              <SupportAvatar name={name} photo={null} />
              <span className="flex min-w-0 flex-1 flex-col gap-[2px]">
                <span className="flex items-center justify-between gap-[8px]">
                  <span className="truncate text-[15px] font-semibold tracking-[-0.3px] text-ink">{who}</span>
                  {request.amount !== null && <span className="shrink-0 text-[15px] font-semibold text-ink">{formatTaka(request.amount)}</span>}
                </span>
                <span className="flex items-center justify-between gap-[8px]">
                  <span className="truncate text-[13px] font-medium text-muted">
                    #{request.referenceCode}
                    {request.serviceName ? ` · ${request.serviceName}` : ''} · {shortTime(request.createdAt)}
                  </span>
                  <span className={`shrink-0 rounded-full px-[8px] py-[1px] text-[11px] font-semibold ${TYPE_CLASS[request.type]}`}>{TYPE_LABEL[request.type]}</span>
                </span>
              </span>
            </button>
          );
        })}
      </div>
    </>
  );
}
