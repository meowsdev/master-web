'use client';

import { useState } from 'react';
import { MemberDetails, MemberStatus, ModerationAction } from '@/types/admin-member.types';
import { Section } from './MemberParts';

interface MemberActionsProps {
  member: Pick<MemberDetails, 'status' | 'isRestricted' | 'role'>;
  /** The provider side's own Block / Ban (missing on an older backend, or when there is no provider side). */
  providerStatus?: MemberStatus;
  /** Only an admin may ban or unban; the backend refuses managers too. */
  canBan: boolean;
  isBusy: boolean;
  onAct: (action: ModerationAction, reason?: string) => void;
}

interface ActionOption {
  action: ModerationAction;
  label: string;
  /** What it does, shown in the confirmation. */
  effect: string;
  isDanger?: boolean;
  /** Taking something away asks for a reason; lifting it does not. */
  asksReason: boolean;
}

/* Which actions make sense right now for this member's state. */
function availableActions(member: MemberActionsProps['member'], canBan: boolean, providerStatus?: MemberStatus): ActionOption[] {
  const isCustomer = member.role === 'CUSTOMER';
  const options: ActionOption[] = [];
  // Block / Ban of a provider close only the provider side: they become a customer and keep using the app as one
  // (owner, 2026-12-09). On the customer that remains, they act on the whole account, as before.
  const isProviderSide = member.role === 'PROVIDER' && member.status === 'ACTIVE' && providerStatus !== undefined;
  const hasClosedProviderSide = isCustomer && member.status === 'ACTIVE' && (providerStatus === 'SUSPENDED' || providerStatus === 'BANNED');

  options.push(
    member.isRestricted
      ? { action: 'UNRESTRICT', label: 'Remove restriction', effect: isCustomer ? 'They can place orders again.' : 'They can be offered new orders again.', asksReason: false }
      : { action: 'RESTRICT', label: 'Restrict orders', effect: isCustomer ? 'They cannot place new orders. They stay signed in.' : 'They get no new orders. They stay signed in and keep their current work.', asksReason: true },
  );

  if (hasClosedProviderSide && providerStatus === 'SUSPENDED') {
    options.push({ action: 'UNBLOCK', label: 'Unblock provider', effect: 'Their provider side opens again: they can switch back to provider.', asksReason: false });
  }
  if (hasClosedProviderSide && providerStatus === 'BANNED' && canBan) {
    options.push({ action: 'UNBAN', label: 'Unban provider', effect: 'Their provider side opens again: they can switch back to provider.', asksReason: false });
  }

  if (isProviderSide) {
    options.push({ action: 'BLOCK', label: 'Block provider', effect: 'Their provider side closes for now: they are moved to the customer side and keep using the app as a customer. Their running orders stay for staff to move.', isDanger: true, asksReason: true });
    if (canBan) {
      options.push({ action: 'BAN', label: 'Ban provider', effect: 'Their provider side closes until an admin lifts it: they are moved to the customer side and keep using the app as a customer. Their running orders stay for staff to move.', isDanger: true, asksReason: true });
    }
    return options;
  }

  if (member.status === 'ACTIVE') {
    options.push({ action: 'BLOCK', label: hasClosedProviderSide ? 'Block account' : 'Block', effect: 'They are signed out and cannot sign in until you unblock them.', isDanger: true, asksReason: true });
  }
  if (member.status === 'SUSPENDED') {
    options.push({ action: 'UNBLOCK', label: 'Unblock', effect: 'They can sign in again.', asksReason: false });
  }
  if (canBan && member.status !== 'BANNED') {
    options.push({ action: 'BAN', label: hasClosedProviderSide ? 'Ban account' : 'Ban', effect: 'A ban is for serious cases: they are signed out and only an admin can lift it.', isDanger: true, asksReason: true });
  }
  if (canBan && member.status === 'BANNED') {
    options.push({ action: 'UNBAN', label: 'Unban', effect: 'They can sign in again.', asksReason: false });
  }
  return options;
}

/* Restrict / block / ban and lift them. Every action asks for a confirmation first, and a reason when it takes something away. */
export function MemberActions({ member, providerStatus, canBan, isBusy, onAct }: MemberActionsProps) {
  const [pending, setPending] = useState<ActionOption | null>(null);
  const [reason, setReason] = useState('');

  const options = availableActions(member, canBan, providerStatus);
  const close = () => {
    setPending(null);
    setReason('');
  };

  return (
    <Section title="Actions">
      <div className="flex flex-wrap gap-[8px]">
        {options.map((option) => (
          <button
            key={option.action}
            type="button"
            disabled={isBusy}
            onClick={() => setPending(option)}
            className={`h-[36px] cursor-pointer rounded-[10px] border px-[14px] text-[14px] font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-50 ${option.isDanger ? 'border-[#d64545] text-[#d64545] hover:bg-[#fde8e8]' : 'border-ink text-ink hover:bg-surface'}`}
          >
            {option.label}
          </button>
        ))}
      </div>

      {pending && (
        <div className="mt-[12px] rounded-[12px] border border-line bg-surface p-[12px]">
          <p className="text-[14px] font-semibold text-ink">{pending.label}?</p>
          <p className="mt-[2px] text-[13px] font-medium text-muted">{pending.effect}</p>
          {pending.asksReason && (
            <textarea
              value={reason}
              onChange={(event) => setReason(event.target.value)}
              maxLength={300}
              rows={2}
              placeholder="Reason (kept in the history)"
              className="mt-[8px] w-full resize-none rounded-[8px] border border-line bg-white p-[8px] text-[14px] font-medium text-ink outline-none focus:border-primary"
            />
          )}
          <div className="mt-[10px] flex gap-[8px]">
            <button
              type="button"
              disabled={isBusy}
              onClick={() => {
                onAct(pending.action, reason);
                close();
              }}
              className={`h-[34px] cursor-pointer rounded-[8px] px-[14px] text-[13px] font-semibold text-white disabled:opacity-50 ${pending.isDanger ? 'bg-[#d64545] hover:bg-[#bd3b3b]' : 'bg-primary hover:bg-primary/90'}`}
            >
              Confirm
            </button>
            <button type="button" onClick={close} className="h-[34px] cursor-pointer rounded-[8px] border border-chip bg-white px-[14px] text-[13px] font-semibold text-ink">
              Cancel
            </button>
          </div>
        </div>
      )}
    </Section>
  );
}
