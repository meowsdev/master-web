'use client';

import { formatTaka } from '@/components/modals/place-order/format-taka';
import { useExpenseClaims } from '@/hooks/useExpenseClaims';
import { useStaffPermissions } from '@/hooks/useStaffPermissions';
import { useOrderPanelStore } from '@/store/useOrderPanelStore';
import { ExpenseClaim, ExpenseClaimStep, ExpenseItem } from '@/types/expense-claim.types';
import { chatActionClass } from './chat-action';
import { Order, OrderStatus } from '@/types/order.types';
import { openRevision } from '@/lib/revision';
import { useT } from '@/lib/i18n';

export type ExpenseClaimViewer = 'PARTNER' | 'SPECIALIST' | 'ADMIN';

const STATUS_LABEL: Record<ExpenseClaim['status'], { text: string; className: string }> = {
  PARTNER_REVIEW: { text: 'Waiting for the partner’s review', className: 'text-[#b7791f]' },
  RETURNED_TO_SPECIALIST: { text: 'Sent back to the specialist', className: 'text-[#b7791f]' },
  PENDING: { text: 'Waiting for an admin’s review', className: 'text-[#b7791f]' },
  APPROVED: { text: 'Approved', className: 'text-primary' },
  REJECTED: { text: 'Sent back', className: 'text-[#d64545]' },
};

const STEP_TEXT: Record<ExpenseClaimStep['action'], string> = {
  SUBMITTED: 'sent it',
  RESUBMITTED: 'fixed it and sent it again',
  PARTNER_ACCEPTED: 'accepted it and sent it to an admin',
  PARTNER_RETURNED: 'sent it back to the specialist',
  ADMIN_RETURNED: 'sent it back to the partner',
  ADMIN_APPROVED: 'approved it',
};
const ROLE_TEXT: Record<ExpenseClaimStep['byRole'], string> = { SPECIALIST: 'Specialist', PARTNER: 'Partner', ADMIN: 'Admin' };

function ItemList({ items }: { items: ExpenseItem[] }) {
  return (
    <ul className="mt-[8px] flex flex-col gap-[4px] text-[14px] font-medium">
      {items.map((item, index) => (
        <li key={`${item.label}-${index}`} className="flex justify-between gap-[12px]">
          <span className="min-w-0">{item.label}</span>
          <span className="shrink-0">{formatTaka(item.amount)}</span>
        </li>
      ))}
    </ul>
  );
}

/* Who did what, with the total at each step, so a changed amount is never a surprise. */
function ClaimHistory({ steps }: { steps: ExpenseClaimStep[] }) {
  const t = useT();

  if (steps.length < 2) return null;
  return (
    <ol className="mt-[8px] flex flex-col gap-[4px] border-l-2 border-line pl-[10px] text-[12px] font-medium text-muted">
      {steps.map((step, index) => (
        <li key={`${step.at}-${index}`}>
          {step.action === 'ADMIN_APPROVED' && step.byId === '' ? (
            <span className="font-semibold text-ink">{t('Auto-approval (1 hour)')}</span>
          ) : (
            <>
              <span className="font-semibold text-ink">{t(ROLE_TEXT[step.byRole])}</span> {t(STEP_TEXT[step.action])}
            </>
          )}{' '}
          · {formatTaka(step.total)}
          {step.note && <span className="block">“{step.note}”</span>}
        </li>
      ))}
    </ol>
  );
}

function ClaimSummary({ claim }: { claim: ExpenseClaim }) {
  const t = useT();
  const status = STATUS_LABEL[claim.status];
  const isApproved = claim.status === 'APPROVED';
  return (
    <div className="border-t border-line pt-[10px] first:border-t-0 first:pt-0">
      <p className={`text-[12px] font-semibold ${status.className}`}>{t(status.text)}</p>
      <ItemList items={isApproved && claim.approvedItems ? claim.approvedItems : claim.items} />
      <dl className="mt-[8px] flex flex-col gap-[2px] text-[13px] font-medium text-muted">
        <div className="flex justify-between"><dt>{t(isApproved ? 'Costs claimed' : 'Costs now')}</dt><dd>{formatTaka(claim.claimedTotal)}</dd></div>
        {isApproved && (
          <>
            <div className="flex justify-between font-semibold text-ink"><dt>{t('Approved costs')}</dt><dd>{formatTaka(claim.approvedTotal ?? 0)}</dd></div>
            <div className="flex justify-between"><dt>{t('Commission')}</dt><dd>{formatTaka(claim.commissionBefore ?? 0)} → {formatTaka(claim.commissionAfter ?? 0)}</dd></div>
          </>
        )}
      </dl>
      <ClaimHistory steps={claim.history ?? []} />
      {/* Older claims have no history: their notes show here instead. */}
      {(claim.history ?? []).length < 2 && claim.reviewNote && <p className="mt-[6px] text-[12px] font-medium text-muted">{t('Admin’s note')}: {claim.reviewNote}</p>}
    </div>
  );
}

const buttonClass = `mt-[12px] px-[16px] ${chatActionClass}`;

/*
 * Job costs on the order timeline, one card for everyone who handles them (the client never sees it):
 * - specialist: sends costs (they go to the partner); fixes and sends again what the partner sent back;
 * - partner: sends their own costs (straight to the admin); reviews what the specialist sent or the admin sent back;
 * - admin: reviews what reaches them, and approves or sends it back to the partner.
 */
export function ExpenseClaimsCard({ order, userId, viewer }: { order: Order; userId: string; viewer: ExpenseClaimViewer }) {
  const t = useT();
  const { claims } = useExpenseClaims(order.id, userId);
  const { canReviewExpenses, canAddCostsToClosedOrder } = useStaffPermissions();
  const openPanel = useOrderPanelStore((state) => state.open);
  const waitingFor = (status: ExpenseClaim['status']) => claims.some((claim) => claim.status === status);
  // Costs are written in the Work Complete, Revision Done or Cancel form; this card only follows them.
  /*
   * Costs are written while the work is being closed, never afterwards (owner, 2026-12-17): a completed order
   * offers no way to add them here. A cancelled order that took cash is the one case left, because its costs
   * were never asked for at all; to change a completed order's costs, reopen it with a revision.
   */
  const isClosed = order.orderStatus === OrderStatus.CANCELLED && Number(order.cancelPaidAmount ?? 0) > 0;
  const isClaimOpen = claims.some((claim) => claim.status === 'PENDING' || claim.status === 'PARTNER_REVIEW' || claim.status === 'RETURNED_TO_SPECIALIST');
  const canAdminAdd = viewer === 'ADMIN' && canAddCostsToClosedOrder && isClosed && !isClaimOpen && !openRevision(order);
  if (claims.length === 0 && !canAdminAdd) return null;

  return (
    <article className="w-full max-w-[460px] self-center rounded-[16px] bg-white p-[16px] text-ink shadow-sm">
      <h3 className="text-[13px] font-semibold">{t('Parts / costs')}</h3>
      {claims.length === 0 ? (
        <p className="mt-[6px] text-[13px] font-medium text-muted">{t('No costs were written. If the partner forgot, add them here.')}</p>
      ) : (
        <div className="mt-[10px] flex flex-col gap-[10px]">
          {claims.map((claim) => <ClaimSummary key={claim.id} claim={claim} />)}
        </div>
      )}
      {canAdminAdd && (
        <button type="button" onClick={() => openPanel(order.id, 'expenseClaim')} className={buttonClass}>
          {t('Add costs')}
        </button>
      )}

      {viewer === 'SPECIALIST' && waitingFor('RETURNED_TO_SPECIALIST') && (
        <button type="button" onClick={() => openPanel(order.id, 'expenseClaim')} className={buttonClass}>
          {t('Fix it and send again')}
        </button>
      )}
      {viewer === 'PARTNER' && waitingFor('PARTNER_REVIEW') && (
        <button type="button" onClick={() => openPanel(order.id, 'expenseReview')} className={buttonClass}>
          {t('Review')}
        </button>
      )}
      {viewer === 'ADMIN' && (waitingFor('PENDING') || waitingFor('PARTNER_REVIEW')) && canReviewExpenses && (
        <button type="button" onClick={() => openPanel(order.id, 'expenseReview')} className={buttonClass}>
          {t('Review')}
        </button>
      )}
    </article>
  );
}
