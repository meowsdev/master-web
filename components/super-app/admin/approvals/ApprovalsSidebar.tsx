'use client';

import { ReactNode, useMemo, useState } from 'react';
import { formatTaka } from '@/components/modals/place-order/format-taka';
import { useAdminPendingRequests } from '@/hooks/useAdminRequests';
import { useDecideDueCash } from '@/hooks/useDueCash';
import { useDecideManualPayment } from '@/hooks/useManualPayment';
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
  DUE_CASH: 'ক্যাশ জমা',
  MANUAL_PAYMENT: 'বিকাশ',
};
const TYPE_CLASS: Record<PendingRequestType, string> = {
  COMPLETED: 'bg-secondary/60 text-ink',
  HOLD: 'bg-[#fff4e5] text-[#b7791f]',
  CANCELLED: 'bg-[#fdecec] text-[#d64545]',
  EXPENSE: 'bg-surface text-ink',
  DUE_CASH: 'bg-secondary/60 text-ink',
  MANUAL_PAYMENT: 'bg-[#fff4e5] text-[#b7791f]',
};
const TYPES: PendingRequestType[] = ['COMPLETED', 'HOLD', 'CANCELLED', 'EXPENSE', 'DUE_CASH', 'MANUAL_PAYMENT'];
/** The sidebar adds its own "All" chip first. */
const FILTERS = TYPES.map((type) => TYPE_LABEL[type]);

const ROLE_LABEL: Record<string, string> = { PROVIDER: 'Provider', TECHNICIAN: 'Technician', ADMIN: 'Admin' };

const shortTime = (iso: string) =>
  new Date(iso).toLocaleString('bn-BD-u-nu-latn', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' });

/*
 * Admin's requests (the "রিকোয়েস্ট" tab of All orders since 2026-12-07, formerly the rail's "অনুমোদন"): every Work Complete, Hold and Cancel request and every cost claim that waits for an
 * admin, oldest first, one chip per kind. A row opens its order with the review panel on the right, where it is
 * approved or rejected.
 * "ক্যাশ জমা" (owner, 2026-12-09): cash a provider paid for their due, sent to this counselor (an admin sees all). The
 * row has "টাকা পেয়েছি" / "পাইনি" itself, since it may have no order; opening it shows the order's details (who took
 * the cash), or the provider's details when there is no order.
 * "বিকাশ" (owner, 2026-12-11): money sent by hand to the company's bKash number. The row shows the proof (the
 * sender's number, the TrxID and the screenshot) and is answered right here: approving it runs the real payment.
 */
export function ApprovalsSidebar({ user, onOpened, onOpenAuth, topSlot, profileSlot }: { user: User; onOpened: () => void; onOpenAuth: () => void; topSlot?: ReactNode; profileSlot?: ReactNode }) {
  const { data: requests = [], isLoading, isError } = useAdminPendingRequests(user.id);
  const selectOrder = useOrderHistoryStore((state) => state.select);
  const openOrderId = useOrderHistoryStore(selectOpenOrderId(user.id));
  const openPanel = useOrderPanelStore((state) => state.open);
  const [searchQuery, setSearchQuery] = useState('');
  const [filter, setFilter] = useState('All');
  const decideCash = useDecideDueCash(user.id, null);
  const decideBkash = useDecideManualPayment(user.id);

  const chipCounts = useMemo(() => {
    const counts: Record<string, number> = { All: requests.length };
    for (const type of TYPES) counts[TYPE_LABEL[type]] = requests.filter((request) => request.type === type).length;
    return counts;
  }, [requests]);

  const visible = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    return requests
      .filter((request) => filter === 'All' || TYPE_LABEL[request.type] === filter)
      .filter((request) => !query || `${request.referenceCode ?? ''} ${request.requestedByName ?? ''} ${request.serviceName ?? ''} ${request.transactionId ?? ''}`.toLowerCase().includes(query));
  }, [requests, filter, searchQuery]);

  const open = (request: PendingRequest) => {
    if (!request.orderId) {
      // A payment with no order: whoever sent it.
      const memberId = request.providerUserId ?? request.payerUserId;
      if (memberId) openPanel(memberId, 'adminMember');
      return;
    }
    selectOrder(user.id, request.orderId);
    openPanel(
      request.orderId,
      request.type === 'EXPENSE'
        ? 'expenseReview'
        : request.type === 'DUE_CASH' || request.type === 'MANUAL_PAYMENT'
          ? 'orderDetails'
          : 'statusRequestReview',
    );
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
          const isCash = request.type === 'DUE_CASH';
          const isBkash = request.type === 'MANUAL_PAYMENT';
          return (
            <div key={`${request.type}-${request.id}`}>
            <button
              type="button"
              onClick={() => open(request)}
              className={`flex w-full cursor-pointer items-center gap-[12px] rounded-[12px] p-[10px] text-left transition-colors hover:bg-surface ${request.orderId && openOrderId === request.orderId ? 'bg-surface' : ''}`}
            >
              <SupportAvatar name={name} photo={null} />
              <span className="flex min-w-0 flex-1 flex-col gap-[2px]">
                <span className="flex items-center justify-between gap-[8px]">
                  <span className="truncate text-[15px] font-semibold tracking-[-0.3px] text-ink">{who}</span>
                  {request.amount !== null && <span className="shrink-0 text-[15px] font-semibold text-ink">{formatTaka(request.amount)}</span>}
                </span>
                <span className="flex items-center justify-between gap-[8px]">
                  <span className="truncate text-[13px] font-medium text-muted">
                    {request.referenceCode ? `#${request.referenceCode}` : 'অর্ডার নেই'}
                    {request.serviceName ? ` · ${request.serviceName}` : ''} · {shortTime(request.createdAt)}
                  </span>
                  <span className={`shrink-0 rounded-full px-[8px] py-[1px] text-[11px] font-semibold ${TYPE_CLASS[request.type]}`}>{TYPE_LABEL[request.type]}</span>
                </span>
              </span>
            </button>
            {isBkash && (
              // The proof, so the money is checked against the bKash account before it is accepted.
              <div className="flex flex-col gap-[8px] pb-[10px] pl-[66px] pr-[10px]">
                <p className="text-[12px] font-medium text-muted">
                  পাঠানো নাম্বার: <b className="text-ink">{request.senderNumber}</b> · TrxID: <b className="text-ink">{request.transactionId}</b>
                  {request.payerNote ? ` · ${request.payerNote}` : ''}
                </p>
                {request.screenshotUrl && (
                  <a href={request.screenshotUrl} target="_blank" rel="noreferrer" className="block">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={request.screenshotUrl} alt="পেমেন্টের স্ক্রিনশট" className="max-h-[160px] w-full rounded-[10px] border border-line object-contain" />
                  </a>
                )}
                <div className="flex gap-[8px]">
                  <button
                    type="button"
                    disabled={decideBkash.isPending}
                    onClick={() => decideBkash.mutate({ id: request.id, isReceived: true })}
                    className="h-[40px] flex-1 cursor-pointer rounded-[10px] bg-primary text-[14px] font-semibold text-white hover:bg-primary/90 disabled:cursor-not-allowed disabled:bg-primary-disabled"
                  >
                    টাকা পেয়েছি
                  </button>
                  <button
                    type="button"
                    disabled={decideBkash.isPending}
                    onClick={() => {
                      const reason = window.prompt(`${formatTaka(request.amount ?? 0)} পাননি? কারণটি লিখুন (পেমেন্টকারীকে জানানো হবে)।`, '');
                      if (reason === null) return;
                      decideBkash.mutate({ id: request.id, isReceived: false, reviewNote: reason.trim() || undefined });
                    }}
                    className="h-[40px] cursor-pointer rounded-[10px] border border-chip bg-white px-[16px] text-[14px] font-semibold text-ink disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    পাইনি
                  </button>
                </div>
              </div>
            )}
            {isCash && (
              <div className="flex gap-[8px] pb-[10px] pl-[66px] pr-[10px]">
                <button
                  type="button"
                  disabled={decideCash.isPending}
                  onClick={() => decideCash.mutate({ id: request.id, isReceived: true })}
                  className="h-[40px] flex-1 cursor-pointer rounded-[10px] bg-primary text-[14px] font-semibold text-white hover:bg-primary/90 disabled:cursor-not-allowed disabled:bg-primary-disabled"
                >
                  টাকা পেয়েছি
                </button>
                <button
                  type="button"
                  disabled={decideCash.isPending}
                  onClick={() => {
                    if (window.confirm(`${formatTaka(request.amount ?? 0)} পাননি? রিকোয়েস্ট বাতিল হবে, ডিউ যেমন আছে থাকবে।`)) decideCash.mutate({ id: request.id, isReceived: false });
                  }}
                  className="h-[40px] cursor-pointer rounded-[10px] border border-chip bg-white px-[16px] text-[14px] font-semibold text-ink disabled:cursor-not-allowed disabled:opacity-50"
                >
                  পাইনি
                </button>
              </div>
            )}
            </div>
          );
        })}
      </div>
    </>
  );
}
