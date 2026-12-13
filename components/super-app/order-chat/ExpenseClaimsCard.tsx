'use client';

import { formatTaka } from '@/components/modals/place-order/format-taka';
import { useExpenseClaims } from '@/hooks/useExpenseClaims';
import { useStaffPermissions } from '@/hooks/useStaffPermissions';
import { useOrderPanelStore } from '@/store/useOrderPanelStore';
import { ExpenseClaim, ExpenseClaimStep, ExpenseItem } from '@/types/expense-claim.types';
import { chatActionClass } from './chat-action';
import { Order, OrderStatus } from '@/types/order.types';
import { openRevision } from '@/lib/revision';

export type ExpenseClaimViewer = 'PARTNER' | 'SPECIALIST' | 'ADMIN';

const STATUS_LABEL: Record<ExpenseClaim['status'], { text: string; className: string }> = {
<<<<<<< Updated upstream
  PARTNER_REVIEW: { text: 'পার্টনারের রিভিউয়ের অপেক্ষায়', className: 'text-[#b7791f]' },
  RETURNED_TO_SPECIALIST: { text: 'স্পেশালিস্টের কাছে ফেরত গেছে', className: 'text-[#b7791f]' },
  PENDING: { text: 'এডমিন রিভিউয়ের অপেক্ষায়', className: 'text-[#b7791f]' },
  APPROVED: { text: 'অনুমোদিত', className: 'text-primary' },
  REJECTED: { text: 'ফেরত পাঠানো হয়েছে', className: 'text-[#d64545]' },
};

const STEP_TEXT: Record<ExpenseClaimStep['action'], string> = {
  SUBMITTED: 'পাঠিয়েছে',
  RESUBMITTED: 'ঠিক করে আবার পাঠিয়েছে',
  PARTNER_ACCEPTED: 'Accept করে এডমিনকে পাঠিয়েছে',
  PARTNER_RETURNED: 'স্পেশালিস্টকে ফেরত পাঠিয়েছে',
  ADMIN_RETURNED: 'পার্টনারকে ফেরত পাঠিয়েছে',
  ADMIN_APPROVED: 'অনুমোদন দিয়েছে',
};
const ROLE_TEXT: Record<ExpenseClaimStep['byRole'], string> = { SPECIALIST: 'স্পেশালিস্ট', PARTNER: 'পার্টনার', ADMIN: 'এডমিন' };
=======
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
>>>>>>> Stashed changes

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
  if (steps.length < 2) return null;
  return (
    <ol className="mt-[8px] flex flex-col gap-[4px] border-l-2 border-line pl-[10px] text-[12px] font-medium text-muted">
      {steps.map((step, index) => (
        <li key={`${step.at}-${index}`}>
          {step.action === 'ADMIN_APPROVED' && step.byId === '' ? (
            <span className="font-semibold text-ink">Auto-approval (1 hour)</span>
          ) : (
            <>
              <span className="font-semibold text-ink">{ROLE_TEXT[step.byRole]}</span> {STEP_TEXT[step.action]}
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
  const status = STATUS_LABEL[claim.status];
  const isApproved = claim.status === 'APPROVED';
  return (
    <div className="border-t border-line pt-[10px] first:border-t-0 first:pt-0">
      <p className={`text-[12px] font-semibold ${status.className}`}>{status.text}</p>
      <ItemList items={isApproved && claim.approvedItems ? claim.approvedItems : claim.items} />
      <dl className="mt-[8px] flex flex-col gap-[2px] text-[13px] font-medium text-muted">
        <div className="flex justify-between"><dt>{isApproved ? 'Costs claimed' : 'Costs now'}</dt><dd>{formatTaka(claim.claimedTotal)}</dd></div>
        {isApproved && (
          <>
            <div className="flex justify-between font-semibold text-ink"><dt>Approved costs</dt><dd>{formatTaka(claim.approvedTotal ?? 0)}</dd></div>
            <div className="flex justify-between"><dt>Commission</dt><dd>{formatTaka(claim.commissionBefore ?? 0)} → {formatTaka(claim.commissionAfter ?? 0)}</dd></div>
          </>
        )}
      </dl>
      <ClaimHistory steps={claim.history ?? []} />
      {/* Older claims have no history: their notes show here instead. */}
      {(claim.history ?? []).length < 2 && claim.reviewNote && <p className="mt-[6px] text-[12px] font-medium text-muted">Admin’s note: {claim.reviewNote}</p>}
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
  const { claims } = useExpenseClaims(order.id, userId);
  const { canReviewExpenses } = useStaffPermissions();
  const openPanel = useOrderPanelStore((state) => state.open);
  const waitingFor = (status: ExpenseClaim['status']) => claims.some((claim) => claim.status === status);
  // Costs are written in the Work Complete, Revision Done or Cancel form; this card follows them. A cost the
  // partner forgot is added by an admin (approved at once), on a closed order with no claim still waiting.
  const isClosed = Boolean(order.completedAt) || (order.orderStatus === OrderStatus.CANCELLED && Number(order.cancelPaidAmount ?? 0) > 0);
  const isClaimOpen = claims.some((claim) => claim.status === 'PENDING' || claim.status === 'PARTNER_REVIEW' || claim.status === 'RETURNED_TO_SPECIALIST');
  const canAdminAdd = viewer === 'ADMIN' && canReviewExpenses && isClosed && !isClaimOpen && !openRevision(order);
  if (claims.length === 0 && !canAdminAdd) return null;

  return (
    <article className="w-full max-w-[460px] self-center rounded-[16px] bg-white p-[16px] text-ink shadow-sm">
      <h3 className="text-[13px] font-semibold">Parts / costs</h3>
      {claims.length === 0 ? (
<<<<<<< Updated upstream
        <p className="mt-[6px] text-[13px] font-medium text-muted">কোনো খরচ লেখা হয়নি। পার্টনার ভুলে গিয়ে থাকলে এখান থেকে যোগ করুন।</p>
=======
        <p className="mt-[6px] text-[13px] font-medium text-muted">No costs were written. If the partner forgot, add them here.</p>
>>>>>>> Stashed changes
      ) : (
        <div className="mt-[10px] flex flex-col gap-[10px]">
          {claims.map((claim) => <ClaimSummary key={claim.id} claim={claim} />)}
        </div>
      )}
      {canAdminAdd && (
        <button type="button" onClick={() => openPanel(order.id, 'expenseClaim')} className={buttonClass}>
          Add costs
        </button>
      )}

      {viewer === 'SPECIALIST' && waitingFor('RETURNED_TO_SPECIALIST') && (
        <button type="button" onClick={() => openPanel(order.id, 'expenseClaim')} className={buttonClass}>
          Fix it and send again
        </button>
      )}
      {viewer === 'PARTNER' && waitingFor('PARTNER_REVIEW') && (
        <button type="button" onClick={() => openPanel(order.id, 'expenseReview')} className={buttonClass}>
          Review
        </button>
      )}
      {viewer === 'ADMIN' && waitingFor('PENDING') && canReviewExpenses && (
        <button type="button" onClick={() => openPanel(order.id, 'expenseReview')} className={buttonClass}>
          Review
        </button>
      )}
    </article>
  );
}
