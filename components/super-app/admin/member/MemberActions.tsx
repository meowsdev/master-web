'use client';

import { useState } from 'react';
import { MemberDetails, MemberStatus, ModerationAction } from '@/types/admin-member.types';
import { Section } from './MemberParts';
import { useT } from '@/lib/i18n';

interface MemberActionsProps {
  member: Pick<MemberDetails, 'status' | 'isRestricted' | 'role'>;
  /** The partner side's own Block / Ban (missing on an older backend, or when there is no partner side). */
  partnerStatus?: MemberStatus;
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
function availableActions(member: MemberActionsProps['member'], canBan: boolean, partnerStatus?: MemberStatus): ActionOption[] {
  const isClient = member.role === 'CLIENT';
  const options: ActionOption[] = [];
  // Block / Ban of a partner close only the partner side: they become a client and keep using the app as one
  // (owner, 2026-12-09). On the client that remains, they act on the whole account, as before.
  const isPartnerSide = member.role === 'PARTNER' && member.status === 'ACTIVE' && partnerStatus !== undefined;
  const hasClosedPartnerSide = isClient && member.status === 'ACTIVE' && (partnerStatus === 'SUSPENDED' || partnerStatus === 'BANNED');

  options.push(
    member.isRestricted
      ? { action: 'UNRESTRICT', label: 'Remove restriction', effect: isClient ? 'They can place orders again.' : 'They can be offered new orders again.', asksReason: false }
      : { action: 'RESTRICT', label: 'Restrict orders', effect: isClient ? 'They cannot place new orders. They stay signed in.' : 'They get no new orders. They stay signed in and keep their current work.', asksReason: true },
  );

  if (hasClosedPartnerSide && partnerStatus === 'SUSPENDED') {
    options.push({ action: 'UNBLOCK', label: 'Unblock partner', effect: 'Their partner side opens again: they can switch back to partner.', asksReason: false });
  }
  if (hasClosedPartnerSide && partnerStatus === 'BANNED' && canBan) {
    options.push({ action: 'UNBAN', label: 'Unban partner', effect: 'Their partner side opens again: they can switch back to partner.', asksReason: false });
  }

  if (isPartnerSide) {
    options.push({ action: 'BLOCK', label: 'Block partner', effect: 'Their partner side closes for now: they are moved to the client side and keep using the app as a client. Their running orders stay for staff to move.', isDanger: true, asksReason: true });
    if (canBan) {
      options.push({ action: 'BAN', label: 'Ban partner', effect: 'Their partner side closes until an admin lifts it: they are moved to the client side and keep using the app as a client. Their running orders stay for staff to move.', isDanger: true, asksReason: true });
    }
    return options;
  }

  if (member.status === 'ACTIVE') {
    options.push({ action: 'BLOCK', label: hasClosedPartnerSide ? 'Block account' : 'Block', effect: 'They are signed out and cannot sign in until you unblock them.', isDanger: true, asksReason: true });
  }
  if (member.status === 'SUSPENDED') {
    options.push({ action: 'UNBLOCK', label: 'Unblock', effect: 'They can sign in again.', asksReason: false });
  }
  if (canBan && member.status !== 'BANNED') {
    options.push({ action: 'BAN', label: hasClosedPartnerSide ? 'Ban account' : 'Ban', effect: 'A ban is for serious cases: they are signed out and only an admin can lift it.', isDanger: true, asksReason: true });
  }
  if (canBan && member.status === 'BANNED') {
    options.push({ action: 'UNBAN', label: 'Unban', effect: 'They can sign in again.', asksReason: false });
  }
  return options;
}

/* Restrict / block / ban and lift them. Every action asks for a confirmation first, and a reason when it takes something away. */
export function MemberActions({ member, partnerStatus, canBan, isBusy, onAct }: MemberActionsProps) {
  const t = useT();
  const [pending, setPending] = useState<ActionOption | null>(null);
  const [reason, setReason] = useState('');

  const options = availableActions(member, canBan, partnerStatus);
  const close = () => {
    setPending(null);
    setReason('');
  };

  return (
    <Section title={t('Actions')}>
      <div className="flex flex-wrap gap-[8px]">
        {options.map((option) => (
          <button
            key={option.action}
            type="button"
            disabled={isBusy}
            onClick={() => setPending(option)}
            className={`h-[36px] cursor-pointer rounded-[10px] border px-[14px] text-[14px] font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-50 ${option.isDanger ? 'border-[#d64545] text-[#d64545] hover:bg-[#fde8e8]' : 'border-ink text-ink hover:bg-surface'}`}
          >
            {t(option.label)}
          </button>
        ))}
      </div>

      {pending && (
        <div className="mt-[12px] rounded-[12px] border border-line bg-surface p-[12px]">
          <p className="text-[14px] font-semibold text-ink">{t(pending.label)}?</p>
          <p className="mt-[2px] text-[13px] font-medium text-muted">{t(pending.effect)}</p>
          {pending.asksReason && (
            <textarea
              value={reason}
              onChange={(event) => setReason(event.target.value)}
              maxLength={300}
              rows={2}
              placeholder={t('Reason (kept in the history)')}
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
              {t('Confirm')}
            </button>
            <button type="button" onClick={close} className="h-[34px] cursor-pointer rounded-[8px] border border-chip bg-white px-[14px] text-[13px] font-semibold text-ink">
              {t('Cancel')}
            </button>
          </div>
        </div>
      )}
    </Section>
  );
}
