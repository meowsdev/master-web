'use client';
import type { ReactNode } from 'react';
import { PhoneCopyButton } from '@/components/ui/CopyButton';

import { useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { SidePanelShell } from '@/components/modals/SidePanelShell';
import { formatTaka } from '@/components/modals/place-order/format-taka';
import { UNSERVED_REQUESTS_QUERY_KEY, UnservedRequestStatus, unservedOrderRequestsService } from '@/services/unserved-order-requests.service';
import { UNSERVED_STATUS_LABEL, unservedPlace, useUnservedRequests } from './useUnservedRequests';

<<<<<<< Updated upstream
const CREATOR_LABEL = { CLIENT: 'Client নিজে', ADMIN: 'Staff', PARTNER: 'Partner' } as const;
=======
const CREATOR_LABEL = { CLIENT: 'The client', ADMIN: 'Staff', PARTNER: 'Partner' } as const;
>>>>>>> Stashed changes

const errorMessage = (error: unknown) => {
  const message = (error as { response?: { data?: { message?: string | string[] } } })?.response?.data?.message;
  return Array.isArray(message) ? message[0] : message || 'Could not save';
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
      toast.success('Saved');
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
    <SidePanelShell title="Unserved order" onClose={onClose}>
      <p className="rounded-[12px] bg-surface p-[12px] text-[13px] font-medium text-muted">
<<<<<<< Updated upstream
        এই এলাকায় এই সার্ভিসের কোনো পার্টনার ছিল না, তাই অর্ডার তৈরি হয়নি। এলাকা কভার হলে ক্লায়েন্টকে জানিয়ে &quot;জানানো হয়েছে&quot; দিন।
=======
        There was no partner for this service in this area, so no order was created. Once the area is covered, tell the client and mark it &quot;Told them&quot;.
>>>>>>> Stashed changes
      </p>

      <div className="mt-[12px] divide-y divide-line">
        <Row label="Status" value={UNSERVED_STATUS_LABEL[request.status].text} />
        <Row label="Service" value={request.serviceName} />
        <Row label="Client" value={request.client.name || 'Client'} />
        <Row
          label="Phone"
          value={
            <span className="inline-flex items-center gap-[2px]">
              {request.client.mobileNumber}
              <PhoneCopyButton number={request.client.mobileNumber} />
            </span>
          }
        />
        <Row label="Area" value={unservedPlace(request)} />
        <Row label="Address" value={request.addressDetail} />
        <Row label="Wanted on" value={wantedOn} />
        <Row label="Placed by" value={CREATOR_LABEL[request.createdByRole]} />
        <Row label="Tried at" value={new Date(request.createdAt).toLocaleString('en-GB', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' })} />
        <Row label="Total" value={request.totalAmount ? formatTaka(request.totalAmount) : null} />
      </div>

      {request.description && (
        <div className="mt-[12px] rounded-[12px] bg-surface p-[12px] text-[13px] text-ink">
          <p className="mb-[4px] font-semibold">Details</p>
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
        placeholder="Staff note (optional)"
        className="mt-[16px] w-full resize-none rounded-[8px] border border-line p-[10px] text-[14px] outline-none focus:border-primary"
      />

      <div className="mt-[16px] flex flex-wrap justify-center gap-[8px]">
        {request.status !== 'NOTIFIED' && (
          <button type="button" disabled={isSaving} onClick={() => save('NOTIFIED')} className="h-[40px] cursor-pointer rounded-[10px] bg-primary px-[16px] text-[14px] font-semibold text-white hover:bg-primary/90 disabled:cursor-not-allowed disabled:bg-primary-disabled">
            Told them
          </button>
        )}
        {request.status !== 'CLOSED' && (
          <button type="button" disabled={isSaving} onClick={() => save('CLOSED')} className={buttonClass}>
            Close
          </button>
        )}
        {request.status !== 'OPEN' && (
          <button type="button" disabled={isSaving} onClick={() => save('OPEN')} className={buttonClass}>
            Open again
          </button>
        )}
        <button type="button" disabled={isSaving} onClick={() => save()} className={buttonClass}>
          Save note
        </button>
      </div>
    </SidePanelShell>
  );
}
