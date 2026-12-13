'use client';

import { SidePanelShell } from '@/components/modals/SidePanelShell';
import { formatTaka } from '@/components/modals/place-order/format-taka';
import { useServiceAreaLabel } from '@/hooks/useServiceAreaLabel';
import { Order, OrderStatus, OrderUserProfile, ServiceRevision } from '@/types/order.types';
import { Fact, Section } from '../admin/member/MemberParts';
import { ORDER_STATUS_LABEL } from '../order-history/order-status';
import { isDeliveredAwaitingAccept } from '@/lib/digital-order';
import { heldStatusLabel, isAwaitingPayment } from '../order-list-filters';
import { formatFollowUpAt, isUnassignedHold } from '@/lib/follow-up';
import { OrderCreatorTag } from '../order-history/OrderCreatorTag';
import { useOrderCounselors } from '@/hooks/useOrderCounselors';
import { useAuthStore } from '@/store/useAuthStore';
import { SupportAvatar } from '../support/SupportAvatar';
import { formatScheduleDate } from './order-labels';
import { OrderDueCashSection } from './OrderDueCashSection';
import { useOrderPaymentReceipts } from '@/hooks/useManualPayment';
import { CopyButton, PhoneCopyButton, isWholePhoneNumber } from '@/components/ui/CopyButton';

export type OrderDetailsViewer = 'CLIENT' | 'PARTNER' | 'SPECIALIST' | 'ADMIN';

const formatDateTime = (isoDate?: string | null) =>
  isoDate ? new Date(isoDate).toLocaleString('en-GB', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' }) : '—';

const personName = (person?: OrderUserProfile | null) =>
  person ? person.name || (person.username ? `@${person.username}` : person.maskedPhone) || '—' : '—';

/**
 * A phone number with a copy button, but only when it is the whole number: a number the backend hid reads
 * "017****4585", and a masked number is of no use to copy or call (owner, 2026-12-10).
 */
function PhoneFact({ person, full }: { person?: OrderUserProfile | null; full?: string | null }) {
  const number = full ?? person?.mobileNumber;
  if (!number) return null;
  return (
    <Fact label="Phone">
      <span className="inline-flex items-center gap-[2px]">
        {isWholePhoneNumber(number) ? (
          <a href={`tel:${number}`} className="font-semibold text-primary hover:underline">
            {number}
          </a>
        ) : (
          number
        )}
        <PhoneCopyButton number={number} size={14} />
      </span>
    </Fact>
  );
}

/** Who made the order, in words: the client themselves, their partner, or the office. */
const CREATOR_HOW: Record<string, string> = {
  CLIENT: 'The client placed it in the app',
  PARTNER: 'A partner made it for their client',
  ADMIN: 'Staff made it for the client',
};

const PAYMENT_STATUS_TEXT: Record<string, string> = { UNPAID: 'Unpaid', PARTIAL: 'Partly paid', PAID: 'Paid', REFUNDED: 'Refunded' };

const RECEIPT_ROLE_TEXT: Record<string, string> = {
  ADMIN: 'Admin',
  COUNSELOR: 'Counselor',
  MANAGER: 'Manager',
  SUPPORT: 'Support',
  HR: 'HR',
};

/*
 * "Who took the money": for each payment on this order, online or cash, the staff member who confirmed it — their
 * name, their number and when (owner, 2026-12-12). Office staff only; the API refuses anyone else, and the panel
 * only asks for it when the viewer is staff. Nothing shows while no payment has been confirmed.
 */
function PaymentReceivedBy({ orderId }: { orderId: string }) {
  const { data: receipts = [] } = useOrderPaymentReceipts(orderId, true);
  if (receipts.length === 0) return null;
  return (
    <>
      {receipts.map((receipt) => (
        <Fact key={receipt.id} label={`Money received by (${receipt.method === 'ONLINE' ? 'online' : 'cash'})`}>
          <span className="flex flex-col items-end">
            <span>
              {receipt.confirmedBy?.name ?? 'Office'}
              {receipt.confirmedBy?.role && ` · ${RECEIPT_ROLE_TEXT[receipt.confirmedBy.role] ?? receipt.confirmedBy.role}`}
            </span>
            {receipt.confirmedBy?.phone && <span className="text-[12px] font-medium text-muted">{receipt.confirmedBy.phone}</span>}
            <span className="text-[12px] font-medium text-muted">
              {formatTaka(receipt.amount + receipt.tipAmount)}
              {receipt.confirmedAt ? ` · ${formatDateTime(receipt.confirmedAt)}` : ''}
            </span>
          </span>
        </Fact>
      ))}
    </>
  );
}

/*
 * One trip back for revision on the Timeline: when and why the client sent it, then when it was finished,
 * the partner's / specialist's reason it came back and whether the first job's quality was the cause.
 */
function RevisionHistoryItem({ revision, number }: { revision: ServiceRevision; number: number }) {
  const isDone = revision.revisionStatus === 'COMPLETED';
  return (
    <div className="my-[6px] rounded-[10px] bg-[#fff4e5] p-[10px]">
      <Fact label={`Revision ${number} · sent`}>{formatDateTime(revision.createdAt)}</Fact>
      <p className="mt-[2px] text-[13px] font-medium leading-relaxed text-ink">
        <span className="text-muted">Client: </span>
        {revision.issueDescription}
      </p>

      {isDone ? (
        <>
          <div className="mt-[6px]">
            <Fact label={`Revision ${number} · done`}>{formatDateTime(revision.completedAt ?? revision.updatedAt)}</Fact>
          </div>
          {revision.completionReason && (
            <p className="mt-[2px] text-[13px] font-medium leading-relaxed text-ink">
              <span className="text-muted">Why it came back: </span>
              {revision.completionReason}
            </p>
          )}
          {revision.wasQualityIssue !== null && revision.wasQualityIssue !== undefined && (
            <p className={`mt-[4px] text-[12px] font-semibold ${revision.wasQualityIssue ? 'text-[#d64545]' : 'text-ink'}`}>
              {revision.wasQualityIssue ? 'Quality issue in the first job' : 'Not a quality issue'}
            </p>
          )}
        </>
      ) : (
        <p className="mt-[6px] text-[12px] font-semibold text-[#b7791f]">
          {revision.revisionStatus === 'REJECTED' ? 'Rejected' : 'In revision now'}
        </p>
      )}
    </div>
  );
}

/*
 * The right-hand "Order details" panel, the same for every order whatever its state (waiting, running,
 * completed, cancelled): who the client is, which partner and specialist are on it, what was ordered,
 * where and when, the money, and the reviews. Phone numbers are shown to staff only.
 */
export function OrderDetailsPanel({ order, viewer, onClose }: { order: Order; viewer: OrderDetailsViewer; onClose: () => void }) {
  // Staff only: the counselor looking after the order (the list is staff-only on the server too).
  const isStaffViewer = viewer === 'ADMIN';
  const userId = useAuthStore((state) => state.user?.id);
  const { data: counselors = [] } = useOrderCounselors(isStaffViewer ? userId : null);
  const counselor = order.counselorId ? counselors.find((c) => c.id === order.counselorId) : undefined;
  const creatorRole = order.createdByRole ?? 'CLIENT';
  const detail = order.bookingDetail;
  // A held order (an Unassigned one too) reads Hold, like its row, not the Pending underneath.
  // Complete means the money is settled: an order that still owes reads Active, as it does in every list.
  const status =
    heldStatusLabel(order) ??
    (isDeliveredAwaitingAccept(order)
      ? { text: 'Delivered', className: 'text-brand-blue' }
      : ORDER_STATUS_LABEL[
          isAwaitingPayment(order) ? OrderStatus.IN_PROGRESS : order.orderStatus
        ]);
  // Staff's Unassigned order on hold: no partner and no visit day yet, only its follow-up with the client.
  const isUnassigned = isUnassignedHold(order);
  const areaLabel = useServiceAreaLabel(detail?.districtId, detail?.upazilaId);
  const client = order.client?.user;
  const partner = order.partner;
  const specialist = order.specialist?.user;
  const partnerRating = Number(partner?.rating);
  const isCancelled = order.orderStatus === OrderStatus.CANCELLED;
  const review = order.partnerReview;
  const clientRating = order.clientRating;
  // Every time the order was sent back, oldest first, so the history reads top to bottom.
  const revisions = [...(order.revisions ?? [])].sort(
    (first, second) => new Date(first.createdAt).getTime() - new Date(second.createdAt).getTime(),
  );

  return (
    <SidePanelShell title="Order details" onClose={onClose}>
      <div className="flex items-center justify-between gap-[12px] pb-[16px]">
        <div className="flex min-w-0 flex-col gap-[4px]">
          <p className="flex items-center gap-[2px] text-[18px] font-semibold tracking-[-0.36px] text-ink">
            <span className="truncate">#{order.referenceCode}</span>
            <CopyButton value={order.referenceCode} label="Copy the order number" size={16} />
          </p>
          <p className="truncate text-[13px] font-medium text-muted">{order.service?.category?.name ?? order.service?.name ?? 'Service'}</p>
        </div>
        <span className={`shrink-0 rounded-[8px] bg-surface px-[10px] py-[4px] text-[13px] font-semibold ${status.className}`}>{status.text}</span>
      </div>

      {/* Who made this order and when; staff also see its counselor. */}
      <Section title="Created by">
        <Fact label="Who"><OrderCreatorTag order={order} withName /></Fact>
        <Fact label="How">{CREATOR_HOW[creatorRole] ?? CREATOR_HOW.CLIENT}</Fact>
        <Fact label="When">{formatDateTime(order.createdAt)}</Fact>
      </Section>

      {isStaffViewer && (
        <Section title="Counselor">
          {counselor ? (
            <span className="flex items-center gap-[8px] text-[14px] font-semibold text-ink">
              <SupportAvatar name={counselor.name || 'Counselor'} photo={counselor.profilePhoto} sizeClass="size-[28px]" />
              {counselor.name || 'Counselor'}
            </span>
          ) : (
            <p className="text-[14px] font-medium text-muted">{order.counselorId ? '…' : 'No counselor yet.'}</p>
          )}
        </Section>
      )}

      <Section title="Client">
        <Fact label="Name">{personName(client)}</Fact>
        {client?.username && client.name && <Fact label="Username">@{client.username}</Fact>}
        {/*
          Staff see the number as the backend sends it. A partner / specialist gets it masked, except when the
          client never verified theirs by OTP: then the whole number comes through (owner, 2026-12-10).
        */}
        <PhoneFact person={client} full={order.clientPhoneForWorker} />
<<<<<<< Updated upstream
        {order.clientPhoneForWorker && <p className="mt-[4px] text-[12px] font-medium text-muted">ক্লায়েন্ট OTP ভেরিফাই করেননি, তাই নম্বরটি দেখানো হচ্ছে।</p>}
=======
        {order.clientPhoneForWorker && <p className="mt-[4px] text-[12px] font-medium text-muted">The client has not verified by OTP, so their number is shown.</p>}
>>>>>>> Stashed changes
      </Section>

      <Section title="Partner">
        {/* Until a partner accepts, the partner on the order is only a stand-in, so nobody is named. */}
        {order.isAccepted === false ? (
          <p className="text-[14px] font-medium text-[#b7791f]">{isCancelled ? 'No partner took this order.' : isUnassigned ? 'Unassigned: no partner yet.' : 'Waiting for a partner to accept.'}</p>
        ) : (
          <>
            <Fact label="Name">{partner?.companyName || personName(partner?.user)}</Fact>
            {partner?.user?.username && <Fact label="Username">@{partner.user.username}</Fact>}
            <Fact label="Rating">{partnerRating > 0 ? `★ ${partnerRating.toFixed(1)}` : 'New'}</Fact>
            <PhoneFact person={partner?.user} />
          </>
        )}
      </Section>

      {order.isAccepted !== false && (
        <Section title="Specialist">
          {specialist ? (
            <>
              <Fact label="Name">{personName(specialist)}</Fact>
              <PhoneFact person={specialist} />
            </>
          ) : (
            <p className="text-[14px] font-medium text-muted">The partner is doing the work; no specialist assigned.</p>
          )}
        </Section>
      )}

      <Section title="Service">
        <Fact label="Service">{order.service?.category?.name ?? order.service?.name ?? '—'}</Fact>
        {(detail?.priceBreakdown ?? []).map((line) => (
          <Fact key={line.label} label={line.count > 1 ? `${line.label} × ${line.count}` : line.label}>
            {formatTaka(line.amount)}
          </Fact>
        ))}
        {detail?.description && <p className="mt-[8px] text-[14px] font-medium leading-relaxed text-ink">{detail.description}</p>}
      </Section>

      {detail && (
        <Section title="Where and when">
          <Fact label="Address">{areaLabel ? `${areaLabel} · ${detail.addressDetail}` : detail.addressDetail}</Fact>
          {isUnassigned ? (
            <>
              <Fact label="Visit">Not set yet (chosen when it is sent to a partner)</Fact>
              {isStaffViewer && order.followUpAt && <Fact label="Follow-up">{formatFollowUpAt(order.followUpAt)}</Fact>}
            </>
          ) : (
            <>
              <Fact label="Date">{formatScheduleDate(detail.scheduledDate)}</Fact>
              {/* A digital order has no visit window (docs/digital-service.md): its date is the deadline. */}
              <Fact label="Time">{detail.timeSlot || 'Delivery deadline'}</Fact>
            </>
          )}
        </Section>
      )}

      <Section title="Payment">
        <Fact label="Total">{formatTaka(order.totalPrice)}</Fact>
        {Number(order.advancePaid) > 0 && <Fact label="Paid in advance">{formatTaka(order.advancePaid)}</Fact>}
        <Fact label="Due">{formatTaka(order.dueAmount)}</Fact>
        <Fact label="Status">{PAYMENT_STATUS_TEXT[order.paymentStatus] ?? order.paymentStatus}</Fact>
        {order.paymentAndTip && <Fact label="Paid by">{order.paymentAndTip.paymentMode}</Fact>}
        {order.paymentAndTip && Number(order.paymentAndTip.tipAmount) > 0 && <Fact label="Tip">{formatTaka(order.paymentAndTip.tipAmount)}</Fact>}
        {/* Who took the money: office information, never shown to the client or the partner (owner, 2026-12-12). */}
        {isStaffViewer && <PaymentReceivedBy orderId={order.id} />}
      </Section>

      {/* Staff: cash the partner paid for this order's due, and who took it (owner, 2026-12-09). */}
      {isStaffViewer && <OrderDueCashSection orderId={order.id} />}

      <Section title="Timeline">
        <Fact label="Placed">{formatDateTime(order.createdAt)}</Fact>
        {order.acceptedAt && <Fact label="Accepted">{formatDateTime(order.acceptedAt)}</Fact>}
        {order.completedAt && <Fact label="Completed">{formatDateTime(order.completedAt)}</Fact>}
        {revisions.map((revision, index) => (
          <RevisionHistoryItem key={revision.id} revision={revision} number={index + 1} />
        ))}
        {isCancelled && <Fact label="Cancelled">{formatDateTime(order.updatedAt)}</Fact>}
      </Section>

      {(review || clientRating) && (
        <Section title="Reviews">
          {review && (
            <div className="rounded-[10px] bg-surface p-[10px]">
              <p className="text-[12px] font-medium text-muted">Client → partner</p>
              <p className="text-[14px] font-semibold text-[#f5a524]">
                {'★'.repeat(review.clientRating)}
                <span className="text-muted">{'★'.repeat(Math.max(0, 5 - review.clientRating))}</span>
              </p>
              {review.reviewComment && <p className="mt-[2px] text-[14px] font-medium text-ink">{review.reviewComment}</p>}
            </div>
          )}
          {clientRating && (
            <div className="mt-[8px] rounded-[10px] bg-surface p-[10px]">
              <p className="text-[12px] font-medium text-muted">Partner → client</p>
              <p className="text-[14px] font-semibold text-[#f5a524]">
                {'★'.repeat(clientRating.rating)}
                <span className="text-muted">{'★'.repeat(Math.max(0, 5 - clientRating.rating))}</span>
              </p>
              {clientRating.comment && <p className="mt-[2px] text-[14px] font-medium text-ink">{clientRating.comment}</p>}
            </div>
          )}
        </Section>
      )}
    </SidePanelShell>
  );
}
