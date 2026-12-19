'use client';
import type { ReactNode } from 'react';
import { translate, useT } from '@/lib/i18n';
import { PhoneCopyButton } from '@/components/ui/CopyButton';

import { useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { SidePanelShell } from '@/components/modals/SidePanelShell';
import { formatTaka } from '@/components/modals/place-order/format-taka';
import { UNSERVED_REQUESTS_QUERY_KEY, UnservedRequestStatus, unservedOrderRequestsService } from '@/services/unserved-order-requests.service';
import { UNSERVED_STATUS_LABEL, unservedPlace, useUnservedRequests } from './useUnservedRequests';

const CREATOR_LABEL = { CLIENT: 'The client', ADMIN: 'Staff', PARTNER: 'Partner' } as const;

const errorMessage = (error: unknown) => {
  const message = (error as { response?: { data?: { message?: string | string[] } } })?.response?.data?.message;
  return Array.isArray(message) ? message[0] : message || translate('Could not save');
};

function Row({ label, value }: { label: string; value: ReactNode }) {
  if (!value) return null;
  return (
    <div className="flex justify-between gap-[12px] py-[6px] text-[14px]">
      <span className="shrink-0 text-muted">{label}</span>
      <span className="text-right font-medium text-ink">{value}</span>
    </div>
  );
}

const buttonClass = 'h-[40px] cursor-pointer rounded-[10px] border border-chip bg-white px-[16px] text-[14px] font-semibold text-ink hover:bg-surface disabled:opacity-50';

/*
 * One order nobody could take (no partner covers that area for that service). Staff see what was asked for, call
 * the client once the area is covered, and mark it: told (NOTIFIED), done with (CLOSED), or open again.
 */
export function UnservedRequestPanel({ staffId, requestId, onClose }: { staffId: string; requestId: string; onClose: () => void }) {
  const t = useT();
  const queryClient = useQueryClient();
  const { data: requests = [] } = useUnservedRequests(staffId);
  const request = requests.find((item) => item.id === requestId);
  const [note, setNote] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  if (!request) return null;
  const noteText = note ?? request.adminNote ?? '';

  const save = async (status?: UnservedRequestStatus) => {
    setIsSaving(true);
    try {
      await unservedOrderRequestsService.update(request.id, { status, adminNote: noteText });
      await queryClient.invalidateQueries({ queryKey: [UNSERVED_REQUESTS_QUERY_KEY, staffId] });
      toast.success(translate('Saved'));
    } catch (error) {
      toast.error(errorMessage(error));
    } finally {
      setIsSaving(false);
    }
  };

  const wantedOn = request.scheduledDate
    ? `${new Date(request.scheduledDate).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })}${request.timeSlot ? ` · ${request.timeSlot}` : ''}`
    : null;

  return (
    <SidePanelShell title={t('Unserved order')} onClose={onClose}>
      <p className="rounded-[12px] bg-surface p-[12px] text-[13px] font-medium text-muted">
        There was no partner for this service in this area, so no order was created. Once the area is covered, tell the client and mark it &quot;Told them&quot;.
      </p>

      <div className="mt-[12px] divide-y divide-line">
        <Row label={t('Status')} value={t(UNSERVED_STATUS_LABEL[request.status].text)} />
        <Row label={t('Service')} value={request.serviceName} />
        <Row label={t('Client')} value={request.client.name || t('Client')} />
        <Row
          label={t('Phone')}
          value={
            <span className="inline-flex items-center gap-[2px]">
              {request.client.mobileNumber}
              <PhoneCopyButton number={request.client.mobileNumber} />
            </span>
          }
        />
        <Row label={t('Area')} value={unservedPlace(request)} />
        <Row label={t('Address')} value={request.addressDetail} />
        <Row label={t('Wanted on')} value={wantedOn} />
        <Row label={t('Placed by')} value={t(CREATOR_LABEL[request.createdByRole])} />
        <Row label={t('Tried at')} value={new Date(request.createdAt).toLocaleString('en-GB', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' })} />
        <Row label={t('Total')} value={request.totalAmount ? formatTaka(request.totalAmount) : null} />
      </div>

      {request.description && (
        <div className="mt-[12px] rounded-[12px] bg-surface p-[12px] text-[13px] text-ink">
          <p className="mb-[4px] font-semibold">{t('Details')}</p>
          {request.description}
        </div>
      )}

      {request.lines.length > 0 && (
        <div className="mt-[12px] rounded-[12px] border border-line p-[12px]">
          {request.lines.map((line, index) => (
            <div key={`${index}-${line.label}`} className="flex justify-between gap-[10px] py-[2px] text-[13px] text-ink">
              <span>
                {line.label}
                {line.count && line.count > 1 ? ` × ${line.count}` : ''}
              </span>
              <span className="shrink-0">{formatTaka(line.amount)}</span>
            </div>
          ))}
        </div>
      )}

      <textarea
        value={noteText}
        onChange={(event) => setNote(event.target.value)}
        maxLength={500}
        rows={2}
        placeholder={t('Staff note (optional)')}
        className="mt-[16px] w-full resize-none rounded-[8px] border border-line p-[10px] text-[14px] outline-none focus:border-primary"
      />

      <div className="mt-[16px] flex flex-wrap justify-center gap-[8px]">
        {request.status !== 'NOTIFIED' && (
          <button type="button" disabled={isSaving} onClick={() => save('NOTIFIED')} className="h-[40px] cursor-pointer rounded-[10px] bg-primary px-[16px] text-[14px] font-semibold text-white hover:bg-primary/90 disabled:cursor-not-allowed disabled:bg-primary-disabled">
            {t('Told them')}
          </button>
        )}
        {request.status !== 'CLOSED' && (
          <button type="button" disabled={isSaving} onClick={() => save('CLOSED')} className={buttonClass}>
            {t('Close')}
          </button>
        )}
        {request.status !== 'OPEN' && (
          <button type="button" disabled={isSaving} onClick={() => save('OPEN')} className={buttonClass}>
            {t('Open again')}
          </button>
        )}
        <button type="button" disabled={isSaving} onClick={() => save()} className={buttonClass}>
          {t('Save note')}
        </button>
      </div>
    </SidePanelShell>
  );
}
