'use client';

import { HugeiconsIcon } from '@hugeicons/react';
import { Location01Icon } from '@hugeicons/core-free-icons';
import { UnservedOrderRequest } from '@/services/unserved-order-requests.service';
import { UNSERVED_STATUS_LABEL, unservedPlace } from './useUnservedRequests';

const formatDay = (iso: string) => new Date(iso).toLocaleDateString('en-GB', { day: '2-digit', month: 'short' });

/*
 * The Orders list's Unserved chip: orders nobody could take because no provider covers that area for that service.
 * A row names the service and the area; opening it shows the details and lets staff mark the customer as told.
 */
export function UnservedRequestsList({ requests, isLoading, selectedId, onSelect }: { requests: UnservedOrderRequest[]; isLoading: boolean; selectedId: string | null; onSelect: (id: string) => void }) {
  if (isLoading) return <p className="p-[16px] text-center text-[14px] font-medium text-muted">Loading...</p>;
  if (requests.length === 0) return <p className="p-[24px] text-center text-[14px] font-medium text-muted">কভার না হওয়া এলাকার কোনো অর্ডার নেই।</p>;

  return (
    <>
      {requests.map((request) => {
        const status = UNSERVED_STATUS_LABEL[request.status];
        const isSelected = request.id === selectedId;
        return (
          <button
            key={request.id}
            type="button"
            onClick={() => onSelect(request.id)}
            aria-current={isSelected ? 'true' : undefined}
            className={`flex w-full cursor-pointer items-center gap-[12px] rounded-[16px] px-[12px] py-[10px] text-left transition-colors ${isSelected ? 'bg-surface' : 'hover:bg-surface/60'}`}
          >
            <span className="flex h-[44px] w-[44px] shrink-0 items-center justify-center rounded-full bg-secondary text-primary">
              <HugeiconsIcon icon={Location01Icon} size={22} strokeWidth={1.8} />
            </span>
            <div className="flex min-w-0 flex-1 flex-col gap-[2px]">
              <div className="flex items-center justify-between gap-[8px]">
                <span className="truncate text-[15px] font-semibold tracking-[-0.3px] text-ink">{request.serviceName}</span>
                <span className={`shrink-0 text-[12px] font-semibold ${status.className}`}>{status.text}</span>
              </div>
              <div className="flex items-center justify-between gap-[8px] text-[13px] font-medium text-muted">
                <span className="truncate">
                  {request.customer.name || 'Customer'} · {unservedPlace(request)}
                </span>
                <span className="shrink-0">{formatDay(request.createdAt)}</span>
              </div>
            </div>
          </button>
        );
      })}
    </>
  );
}
