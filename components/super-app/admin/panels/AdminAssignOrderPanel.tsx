'use client';

import { useState } from 'react';
import { SidePanelShell } from '@/components/modals/SidePanelShell';
import { useAssignableProviders, useAssignOrder, useReassignOrder } from '@/hooks/useAssignOrder';
import { AssignableProvider, AssignmentMode } from '@/services/admin-orders.service';
import { SupportAvatar } from '../../support/SupportAvatar';

const MODES: Array<{ mode: AssignmentMode; title: string; text: string }> = [
  { mode: 'OFFER', title: 'Offer', text: 'The provider can accept or decline. If they do not answer in 15 minutes the order goes back to automatic offers.' },
  { mode: 'ASSIGN', title: 'Assign directly', text: 'The order is theirs at once and the work starts, as if they had accepted it. Use it for urgent cases.' },
];

/** Reassigning a running order: the old provider stays until the change happens. */
const REASSIGN_MODES: Array<{ mode: AssignmentMode; title: string; text: string }> = [
  { mode: 'ASSIGN', title: 'সরাসরি দিয়ে দিন', text: 'অর্ডার এখনই নতুন পার্টনারের। আগের পার্টনার আর তার টেকনিশিয়ান সঙ্গে সঙ্গে সরে যাবেন।' },
  { mode: 'OFFER', title: 'অফার পাঠান', text: 'নতুন পার্টনার ১৫ মিনিটের মধ্যে গ্রহণ করলে তবেই বদল হবে। ততক্ষণ আগের পার্টনারই থাকবেন।' },
];

const displayName = (provider: AssignableProvider) => provider.companyName || provider.user.name || provider.user.username || provider.user.mobileNumber;

function ProviderRow({ provider, isSelected, onSelect }: { provider: AssignableProvider; isSelected: boolean; onSelect: () => void }) {
  const coverage = provider.coversUpazila ? 'Covers this upazila' : provider.coversDistrict ? 'Covers this district' : 'Other area';
  return (
    <button
      type="button"
      disabled={!provider.canAssign}
      onClick={onSelect}
      aria-pressed={isSelected}
      className={`flex w-full cursor-pointer items-center gap-[12px] rounded-[12px] border p-[10px] text-left transition-colors disabled:cursor-not-allowed disabled:opacity-60 ${isSelected ? 'border-primary bg-secondary' : 'border-line bg-white hover:bg-surface'}`}
    >
      <SupportAvatar name={displayName(provider)} photo={provider.user.profilePhoto} sizeClass="size-[40px]" />
      <span className="flex min-w-0 flex-1 flex-col">
        <span className="truncate text-[14px] font-semibold text-ink">{displayName(provider)}</span>
        <span className="truncate text-[12px] font-medium text-muted">
          {provider.user.mobileNumber} · {provider.rating > 0 ? `★ ${provider.rating.toFixed(1)}` : 'New'}
        </span>
        {provider.canAssign ? (
          <span className={`text-[12px] font-semibold ${provider.coversUpazila ? 'text-primary' : provider.coversDistrict ? 'text-[#b7791f]' : 'text-muted'}`}>
            {coverage}
            {provider.hasOpenOffer && ' · has an open offer'}
          </span>
        ) : (
          <span className="text-[12px] font-semibold text-[#d64545]">{provider.blockedReason}</span>
        )}
      </span>
    </button>
  );
}

/*
 * Sends an order nobody accepted to one chosen provider, as an offer or directly. The list is ranked by the
 * backend (who can take it and covers the place first); the backend repeats every check when the admin sends.
 * With isReassign: a running order whose provider has not arrived (usually hours late) goes to another provider,
 * with a reason; once it moves, the old provider and their technician are removed (the order's own provider is
 * not in the list).
 */
export function AdminAssignOrderPanel({ adminId, orderId, onClose, isReassign = false }: { adminId: string; orderId: string; onClose: () => void; isReassign?: boolean }) {
  const { data: providers = [], isLoading, isError, error } = useAssignableProviders(adminId, orderId);
  const assign = useAssignOrder(adminId, orderId, onClose);
  const reassign = useReassignOrder(adminId, orderId, onClose);
  const [search, setSearch] = useState('');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [mode, setMode] = useState<AssignmentMode>(isReassign ? 'ASSIGN' : 'OFFER');
  const [reason, setReason] = useState('');
  const modes = isReassign ? REASSIGN_MODES : MODES;
  const isSending = assign.isPending || reassign.isPending;
  const loadError = (error as { response?: { data?: { message?: string } } } | null)?.response?.data?.message;

  const term = search.trim().toLowerCase();
  const visible = providers.filter((provider) => !term || `${displayName(provider)} ${provider.user.mobileNumber}`.toLowerCase().includes(term));
  const selected = providers.find((provider) => provider.id === selectedId && provider.canAssign);
  const isOutsideArea = Boolean(selected && !selected.coversUpazila && !selected.coversDistrict);

  return (
    <SidePanelShell title={isReassign ? 'পার্টনার বদলান' : 'Send to a provider'} onClose={onClose}>
      <div className="pb-[24px]">
        {isReassign && (
          <>
            <p className="mb-[12px] text-[13px] font-medium leading-relaxed text-muted">
              আগের পার্টনার এখনো পৌঁছাননি। নতুন পার্টনারের কাছে গেলে আগের পার্টনার আর তার টেকনিশিয়ান অর্ডার আর চ্যাট থেকে সরে যাবেন, আর তিনি লেট থাকলে
              তার র‍্যাঙ্কিং-এ লেট হিসেবে গোনা হবে (জরিমানা নেই)। নতুন পার্টনারের পৌঁছানোর সময় বদলের মুহূর্ত থেকে নতুন করে গোনা হবে।
            </p>
            <textarea
              value={reason}
              onChange={(event) => setReason(event.target.value)}
              maxLength={300}
              rows={2}
              placeholder="কেন বদলাচ্ছেন? (যেমন: ৩ ঘণ্টা লেট, ফোন ধরছেন না)"
              className="mb-[12px] w-full resize-none rounded-[10px] border border-line bg-white px-[12px] py-[8px] text-[13px] font-medium text-ink outline-none placeholder:text-muted focus:border-primary"
            />
          </>
        )}
        <fieldset className="mb-[16px] flex flex-col gap-[8px]">
          {modes.map((option) => (
            <label key={option.mode} className={`flex cursor-pointer gap-[10px] rounded-[12px] border p-[10px] ${mode === option.mode ? 'border-primary bg-secondary' : 'border-line'}`}>
              <input type="radio" name="assign-mode" checked={mode === option.mode} onChange={() => setMode(option.mode)} className="mt-[3px] accent-primary" />
              <span>
                <span className="block text-[14px] font-semibold text-ink">{option.title}</span>
                <span className="block text-[12px] font-medium leading-relaxed text-muted">{option.text}</span>
              </span>
            </label>
          ))}
        </fieldset>

        <input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search providers..." className="mb-[10px] h-[40px] w-full rounded-[8px] border border-line px-[10px] text-[14px] text-ink outline-none focus:border-primary" />

        {isLoading && <p className="text-[14px] font-medium text-muted">Loading providers...</p>}
        {isError && <p className="text-[14px] font-medium text-[#d64545]">{loadError ?? (isReassign ? 'এই অর্ডারের পার্টনার আর বদলানো যাবে না।' : 'This order is no longer waiting for a provider.')}</p>}
        <ul className="flex flex-col gap-[8px]">
          {visible.map((provider) => (
            <li key={provider.id}>
              <ProviderRow provider={provider} isSelected={provider.id === selected?.id} onSelect={() => setSelectedId(provider.id)} />
            </li>
          ))}
        </ul>
        {!isLoading && !isError && visible.length === 0 && <p className="py-[12px] text-[14px] font-medium text-muted">No provider found.</p>}

        {isOutsideArea && <p className="mt-[12px] rounded-[10px] bg-[#fff4e5] p-[10px] text-[13px] font-medium text-[#b7791f]">This provider does not cover the order&apos;s area. You can still send it.</p>}

        <div className="mt-[20px] flex justify-center">
          <button
            type="button"
            disabled={!selected || isSending || (isReassign && reason.trim().length < 3)}
            onClick={() => {
              if (!selected) return;
              if (isReassign) reassign.mutate({ providerId: selected.id, mode, reason: reason.trim() });
              else assign.mutate({ providerId: selected.id, mode });
            }}
            className="cursor-pointer rounded-[8px] bg-primary px-[20px] py-[8px] text-[14px] font-semibold text-white transition-colors hover:bg-primary/90 disabled:cursor-not-allowed disabled:bg-primary-disabled"
          >
            {isSending ? 'Sending...' : isReassign ? (mode === 'OFFER' ? 'অফার পাঠান' : 'পার্টনার বদলান') : mode === 'OFFER' ? 'Send offer' : 'Assign order'}
          </button>
        </div>
      </div>
    </SidePanelShell>
  );
}
