'use client';

import { UnservedOrderRequest } from '@/services/unserved-order-requests.service';
import { UNSERVED_STATUS_LABEL, unservedPlace } from './useUnservedRequests';
import { Skeleton } from '@/components/ui/Skeleton';
import { LoadingState } from '@/components/ui/BrandLoader';
import { SidebarEmpty } from '../../SidebarList';
import { useT } from '@/lib/i18n';

const formatDay = (iso: string) => new Date(iso).toLocaleDateString('en-GB', { day: '2-digit', month: 'short' });

/*
 * The Orders list's Unserved chip: orders nobody could take because no partner covers that area for that service.
 * A row names the service and the area; opening it shows the details and lets staff mark the client as told.
 */
export function UnservedRequestsList({ requests, isLoading, selectedId, onSelect }: { requests: UnservedOrderRequest[]; isLoading: boolean; selectedId: string | null; onSelect: (id: string) => void }) {
  const t = useT();
  if (isLoading) return <LoadingState />;
  if (requests.length === 0) return <SidebarEmpty>{t('There is no order from an uncovered area.')}</SidebarEmpty>;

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
            <ServicePicture source={request.servicePicture ?? null} />
            <div className="flex min-w-0 flex-1 flex-col gap-[2px]">
              <div className="flex items-center justify-between gap-[8px]">
                <span className="truncate text-[15px] font-semibold tracking-[-0.3px] text-ink">{request.serviceName}</span>
                <span className={`shrink-0 text-[12px] font-semibold ${status.className}`}>{t(status.text)}</span>
              </div>
              <div className="flex items-center justify-between gap-[8px] text-[13px] font-medium text-muted">
                <span className="truncate">
                  {request.client.name || t('Client')} · {unservedPlace(request)}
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

const isImageSource = (value: string) => /^(https?:)?\//.test(value);

/** The row's picture: the service's photo, else its main service's icon (an emoji), else a skeleton. */
function ServicePicture({ source }: { source: string | null }) {
  return (
    <span className="flex size-[44px] shrink-0 items-center justify-center overflow-hidden rounded-full bg-secondary text-[22px] text-primary">
      {source && isImageSource(source) ? (
        // eslint-disable-next-line @next/next/no-img-element -- service pictures come from the backend's uploads
        <img src={source} alt="" className="size-full object-cover" />
      ) : source ? (
        <span aria-hidden>{source}</span>
      ) : (
        <Skeleton className="size-full" />
      )}
    </span>
  );
}
