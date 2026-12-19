'use client';

import { useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { SidePanelShell } from '@/components/modals/SidePanelShell';
import { SchedulePickerDialog, shortSlotLabel } from '@/components/modals/place-order/SchedulePickerDialog';
import { useBookingTimeSlots } from '@/hooks/useBookingTimeSlots';
import { isUnassignedHold } from '@/lib/follow-up';
import { Order } from '@/types/order.types';
import { useAssignablePartners, useAssignOrder, useReassignOrder } from '@/hooks/useAssignOrder';
import { AssignablePartner, AssignmentMode } from '@/services/admin-orders.service';
import { PermanentTag } from '../../PermanentTag';
import { SupportAvatar } from '../../support/SupportAvatar';
import { useT } from '@/lib/i18n';

const MODES: Array<{ mode: AssignmentMode; title: string; text: string }> = [
  { mode: 'OFFER', title: 'Offer', text: 'By the system rule the offer goes to 5 partners at a time (by ranking, starting fresh). Whoever accepts first gets the order; if nobody takes it, the next 5.' },
  { mode: 'ASSIGN', title: 'Assign directly', text: 'Pick a partner: the order is theirs at once and the work starts.' },
];

/** Reassigning a running order: the old partner stays until the change happens. */
const REASSIGN_MODES: Array<{ mode: AssignmentMode; title: string; text: string }> = [
  { mode: 'ASSIGN', title: 'Give it directly', text: 'The order is the new partner\'s right away. The previous partner and their specialist are removed at once.' },
  { mode: 'OFFER', title: 'Send an offer', text: 'Changes only if the new partner accepts within 15 minutes.' },
];

const displayName = (partner: AssignablePartner) => partner.companyName || partner.user.name || partner.user.username || partner.user.mobileNumber;

function PartnerRow({ partner, isSelected, onSelect }: { partner: AssignablePartner; isSelected: boolean; onSelect: () => void }) {
  const t = useT();
  const coverage = partner.coversUpazila ? t('Covers this upazila') : partner.coversDistrict ? t('Covers this district') : t('Other area');
  return (
    <button
      type="button"
      disabled={!partner.canAssign}
      onClick={onSelect}
      aria-pressed={isSelected}
      className={`flex w-full cursor-pointer items-center gap-[12px] rounded-[12px] border p-[10px] text-left transition-colors disabled:cursor-not-allowed disabled:opacity-60 ${isSelected ? 'border-primary bg-secondary' : 'border-line bg-white hover:bg-surface'}`}
    >
      <SupportAvatar name={displayName(partner)} photo={partner.user.profilePhoto} sizeClass="size-[40px]" />
      <span className="flex min-w-0 flex-1 flex-col">
        <span className="flex min-w-0 items-center gap-[6px]">
          <span className="truncate text-[14px] font-semibold text-ink">{displayName(partner)}</span>
          {partner.isCompanyEmployee && <PermanentTag small />}
        </span>
        <span className="truncate text-[12px] font-medium text-muted">
          {partner.user.mobileNumber} · {partner.rating > 0 ? `★ ${partner.rating.toFixed(1)}` : t('New')}
        </span>
        {partner.canAssign ? (
          <span className={`text-[12px] font-semibold ${partner.coversUpazila ? 'text-primary' : partner.coversDistrict ? 'text-[#b7791f]' : 'text-muted'}`}>
            {coverage}
            {partner.hasOpenOffer && ` · ${t('has an open offer')}`}
          </span>
        ) : (
          <span className="text-[12px] font-semibold text-[#d64545]">{partner.blockedReason}</span>
        )}
      </span>
    </button>
  );
}

/*
 * Sends an order nobody accepted to one chosen partner, as an offer or directly. The list is ranked by the
 * backend (who can take it and covers the place first); the backend repeats every check when the admin sends.
 * With isReassign: a running order whose partner has not arrived (usually hours late) goes to another partner,
 * with a reason; once it moves, the old partner and their specialist are removed (the order's own partner is
 * not in the list).
 */
export function AdminAssignOrderPanel({ adminId, orderId, onClose, isReassign = false }: { adminId: string; orderId: string; onClose: () => void; isReassign?: boolean }) {
  const t = useT();
  const { data: partners = [], isLoading, isError, error } = useAssignablePartners(adminId, orderId);
  const assign = useAssignOrder(adminId, orderId, onClose);
  const reassign = useReassignOrder(adminId, orderId, onClose);
  const [search, setSearch] = useState('');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [mode, setMode] = useState<AssignmentMode>(isReassign ? 'ASSIGN' : 'OFFER');
  const [reason, setReason] = useState('');
  const modes = isReassign ? REASSIGN_MODES : MODES;
  // An Unassigned (held) order has no visit yet: staff choose its day and time with the client here (owner, 2026-12-08).
  const queryClient = useQueryClient();
  const order = queryClient.getQueryData<Order[]>(['admin-orders', adminId])?.find((row) => row.id === orderId);
  const needsVisit = !isReassign && Boolean(order && isUnassignedHold(order));
  // Staff only, so the hour windows (owner, 2026-12-12).
  const timeSlots = useBookingTimeSlots();
  const [visit, setVisit] = useState<{ scheduledDate: string; timeSlot: string } | null>(null);
  const [isPickingVisit, setIsPickingVisit] = useState(false);
  const visitSlot = visit ? shortSlotLabel(visit.timeSlot) : null;
  const isSending = assign.isPending || reassign.isPending;
  const loadError = (error as { response?: { data?: { message?: string } } } | null)?.response?.data?.message;

  const term = search.trim().toLowerCase();
  const visible = partners.filter((partner) => !term || `${displayName(partner)} ${partner.user.mobileNumber}`.toLowerCase().includes(term));
  const selected = partners.find((partner) => partner.id === selectedId && partner.canAssign);
  const isOutsideArea = Boolean(selected && !selected.coversUpazila && !selected.coversDistrict);
  // Send to a partner → Offer goes out the system's way (owner, 2026-12-08): nobody is picked, so no list.
  const isSystemOffer = !isReassign && mode === 'OFFER';
  const needsPick = !isSystemOffer;

  return (
    <SidePanelShell title={isReassign ? t('Change the partner') : t('Send to a partner')} onClose={onClose}>
      <div className="pb-[24px]">
        {isReassign && (
          <>
            <p className="mb-[12px] text-[13px] font-medium leading-relaxed text-muted">
              The previous partner has not arrived. Once it goes to a new partner, the previous partner and their specialist are removed from the order and the chat, and if they were late it counts as late in their ranking (there is no fine). The new partner&apos;s arrival clock starts fresh from the moment of the change.
            </p>
            <textarea
              value={reason}
              onChange={(event) => setReason(event.target.value)}
              maxLength={300}
              rows={2}
              placeholder={t('Why? e.g. 3 hours late, not answering')}
              className="mb-[12px] w-full resize-none rounded-[10px] border border-line bg-white px-[12px] py-[8px] text-[13px] font-medium text-ink outline-none placeholder:text-muted focus:border-primary"
            />
          </>
        )}
        {needsVisit && (
          <div className="mb-[16px]">
            <p className="mb-[8px] text-[13px] font-medium leading-relaxed text-muted">
              {t('This is an Unassigned order: the visit day is not set yet. Talk to the client and give a visit day and time.')}
            </p>
            <button
              type="button"
              onClick={() => setIsPickingVisit(true)}
              className={`flex h-[52px] w-full cursor-pointer items-center justify-center rounded-[12px] border px-[16px] text-[15px] font-semibold ${visit ? 'gradient-frame-warm chip-soft-warm border-transparent text-ink [--frame-inset:0px]' : 'border-dashed border-brand-red/50 text-brand-red hover:bg-brand-pink/10'}`}
            >
              {visit && visitSlot ? `${visit.scheduledDate} · ${visitSlot.range} ${visitSlot.period}` : t('Tap to Schedule (visit)')}
            </button>
            {isPickingVisit && (
              <SchedulePickerDialog
                timeSlots={timeSlots}
                initialDate={visit?.scheduledDate ?? ''}
                initialTimeSlot={visit?.timeSlot ?? ''}
                onClose={() => setIsPickingVisit(false)}
                onConfirm={(scheduledDate, timeSlot) => {
                  setVisit({ scheduledDate, timeSlot });
                  setIsPickingVisit(false);
                }}
              />
            )}
          </div>
        )}
        <fieldset className="mb-[16px] flex flex-col gap-[8px]">
          {modes.map((option) => (
            <label key={option.mode} className={`flex cursor-pointer gap-[10px] rounded-[12px] border p-[10px] ${mode === option.mode ? 'border-primary bg-secondary' : 'border-line'}`}>
              <input type="radio" name="assign-mode" checked={mode === option.mode} onChange={() => setMode(option.mode)} className="mt-[3px] accent-primary" />
              <span>
                <span className="block text-[14px] font-semibold text-ink">{t(option.title)}</span>
                <span className="block text-[12px] font-medium leading-relaxed text-muted">{t(option.text)}</span>
              </span>
            </label>
          ))}
        </fieldset>

        {isError && <p className="mb-[10px] text-[14px] font-medium text-[#d64545]">{loadError ?? (isReassign ? t("This order's partner can no longer be changed.") : t('This order is no longer waiting for a partner.'))}</p>}
        {needsPick && (
          <>
            <input value={search} onChange={(event) => setSearch(event.target.value)} placeholder={t('Search partners...')} className="mb-[10px] h-[40px] w-full rounded-[8px] border border-line px-[10px] text-[14px] text-ink outline-none focus:border-primary" />

            {isLoading && <p className="text-[14px] font-medium text-muted">{t('Loading partners...')}</p>}
            <ul className="flex flex-col gap-[8px]">
              {visible.map((partner) => (
                <li key={partner.id}>
                  <PartnerRow partner={partner} isSelected={partner.id === selected?.id} onSelect={() => setSelectedId(partner.id)} />
                </li>
              ))}
            </ul>
            {!isLoading && !isError && visible.length === 0 && <p className="py-[12px] text-[14px] font-medium text-muted">{t('No partner found.')}</p>}
          </>
        )}

        {needsPick && isOutsideArea && <p className="mt-[12px] rounded-[10px] bg-[#fff4e5] p-[10px] text-[13px] font-medium text-[#b7791f]">{t('This partner does not cover the order&apos;s area. You can still send it.')}</p>}

        <div className="mt-[20px] flex justify-center">
          <button
            type="button"
            disabled={(needsPick && !selected) || isSending || isError || (isReassign && reason.trim().length < 3) || (needsVisit && !visit)}
            onClick={() => {
              if (isSystemOffer) {
                assign.mutate({ mode, ...(needsVisit && visit ? { visit } : {}) });
                return;
              }
              if (!selected) return;
              if (isReassign) reassign.mutate({ partnerId: selected.id, mode, reason: reason.trim() });
              else assign.mutate({ partnerId: selected.id, mode, ...(needsVisit && visit ? { visit } : {}) });
            }}
            className="cursor-pointer rounded-[8px] bg-primary px-[20px] py-[8px] text-[14px] font-semibold text-white transition-colors hover:bg-primary/90 disabled:cursor-not-allowed disabled:bg-primary-disabled"
          >
            {isSending ? t('Sending...') : isReassign ? (mode === 'OFFER' ? t('Send the offer') : t('Change the partner')) : mode === 'OFFER' ? t('Send offer') : t('Assign order')}
          </button>
        </div>
      </div>
    </SidePanelShell>
  );
}
