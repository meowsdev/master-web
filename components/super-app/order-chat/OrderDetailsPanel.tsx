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

export type OrderDetailsViewer = 'CUSTOMER' | 'PROVIDER' | 'TECHNICIAN' | 'ADMIN';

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

/** Who made the order, in words: the customer themselves, their provider, or the office. */
const CREATOR_HOW: Record<string, string> = {
  CUSTOMER: 'The customer placed it in the app',
  PROVIDER: 'A provider made it for their customer',
  ADMIN: 'Staff made it for the customer',
};

const PAYMENT_STATUS_TEXT: Record<string, string> = { UNPAID: 'Unpaid', PARTIAL: 'Partly paid', PAID: 'Paid', REFUNDED: 'Refunded' };

const RECEIPT_ROLE_TEXT: Record<string, string> = {
  ADMIN: 'অ্যাডমিন',
  COUNSELOR: 'কাউন্সিলর',
  MANAGER: 'ম্যানেজার',
  SUPPORT: 'সাপোর্ট',
  HR: 'এইচআর',
};

/*
 * "টাকা গ্রহণ করেছেন": for each payment on this order, online or cash, the staff member who confirmed it — their
 * name, their number and when (owner, 2026-12-12). Office staff only; the API refuses anyone else, and the panel
 * only asks for it when the viewer is staff. Nothing shows while no payment has been confirmed.
 */
function PaymentReceivedBy({ orderId }: { orderId: string }) {
  const { data: receipts = [] } = useOrderPaymentReceipts(orderId, true);
  if (receipts.length === 0) return null;
  return (
    <>
      {receipts.map((receipt) => (
        <Fact key={receipt.id} label={`টাকা গ্রহণ করেছেন (${receipt.method === 'ONLINE' ? 'অনলাইন' : 'ক্যাশ'})`}>
          <span className="flex flex-col items-end">
            <span>
              {receipt.confirmedBy?.name ?? 'অফিস'}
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
 * One trip back for revision on the Timeline: when and why the customer sent it, then when it was finished,
 * the provider's / technician's reason it came back and whether the first job's quality was the cause.
 */
function RevisionHistoryItem({ revision, number }: { revision: ServiceRevision; number: number }) {
  const isDone = revision.revisionStatus === 'COMPLETED';
  return (
    <div className="my-[6px] rounded-[10px] bg-[#fff4e5] p-[10px]">
      <Fact label={`Revision ${number} · sent`}>{formatDateTime(revision.createdAt)}</Fact>
      <p className="mt-[2px] text-[13px] font-medium leading-relaxed text-ink">
        <span className="text-muted">Customer: </span>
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
 * completed, cancelled): who the customer is, which provider and technician are on it, what was ordered,
 * where and when, the money, and the reviews. Phone numbers are shown to staff only.
 */
export function OrderDetailsPanel({ order, viewer, onClose }: { order: Order; viewer: OrderDetailsViewer; onClose: () => void }) {
  // Staff only: the counselor looking after the order (the list is staff-only on the server too).
  const isStaffViewer = viewer === 'ADMIN';
  const userId = useAuthStore((state) => state.user?.id);
  const { data: counselors = [] } = useOrderCounselors(isStaffViewer ? userId : null);
  const counselor = order.counselorId ? counselors.find((c) => c.id === order.counselorId) : undefined;
  const creatorRole = order.createdByRole ?? 'CUSTOMER';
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
  // Staff's Unassigned order on hold: no provider and no visit day yet, only its follow-up with the customer.
  const isUnassigned = isUnassignedHold(order);
  const areaLabel = useServiceAreaLabel(detail?.districtId, detail?.upazilaId);
  const customer = order.customer?.user;
  const provider = order.provider;
  const technician = order.technician?.user;
  const providerRating = Number(provider?.rating);
  const isCancelled = order.orderStatus === OrderStatus.CANCELLED;
  const review = order.providerReview;
  const customerRating = order.customerRating;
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
            <CopyButton value={order.referenceCode} label="অর্ডার নম্বর কপি করুন" size={16} />
          </p>
          <p className="truncate text-[13px] font-medium text-muted">{order.service?.category?.name ?? order.service?.name ?? 'Service'}</p>
        </div>
        <span className={`shrink-0 rounded-[8px] bg-surface px-[10px] py-[4px] text-[13px] font-semibold ${status.className}`}>{status.text}</span>
      </div>

      {/* Who made this order and when; staff also see its counselor. */}
      <Section title="Created by">
        <Fact label="Who"><OrderCreatorTag order={order} withName /></Fact>
        <Fact label="How">{CREATOR_HOW[creatorRole] ?? CREATOR_HOW.CUSTOMER}</Fact>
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

      <Section title="Customer">
        <Fact label="Name">{personName(customer)}</Fact>
        {customer?.username && customer.name && <Fact label="Username">@{customer.username}</Fact>}
        {/*
          Staff see the number as the backend sends it. A provider / technician gets it masked, except when the
          customer never verified theirs by OTP: then the whole number comes through (owner, 2026-12-10).
        */}
        <PhoneFact person={customer} full={order.customerPhoneForWorker} />
        {order.customerPhoneForWorker && <p className="mt-[4px] text-[12px] font-medium text-muted">কাস্টমার OTP ভেরিফাই করেননি, তাই নম্বরটি দেখানো হচ্ছে।</p>}
      </Section>

      <Section title="Provider">
        {/* Until a provider accepts, the provider on the order is only a stand-in, so nobody is named. */}
        {order.isAccepted === false ? (
          <p className="text-[14px] font-medium text-[#b7791f]">{isCancelled ? 'No provider took this order.' : isUnassigned ? 'Unassigned: no provider yet.' : 'Waiting for a provider to accept.'}</p>
        ) : (
          <>
            <Fact label="Name">{provider?.companyName || personName(provider?.user)}</Fact>
            {provider?.user?.username && <Fact label="Username">@{provider.user.username}</Fact>}
            <Fact label="Rating">{providerRating > 0 ? `★ ${providerRating.toFixed(1)}` : 'New'}</Fact>
            <PhoneFact person={provider?.user} />
          </>
        )}
      </Section>

      {order.isAccepted !== false && (
        <Section title="Technician">
          {technician ? (
            <>
              <Fact label="Name">{personName(technician)}</Fact>
              <PhoneFact person={technician} />
            </>
          ) : (
            <p className="text-[14px] font-medium text-muted">The provider is doing the work; no technician assigned.</p>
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
              <Fact label="Visit">Not set yet (chosen when it is sent to a provider)</Fact>
              {isStaffViewer && order.followUpAt && <Fact label="Follow-up">{formatFollowUpAt(order.followUpAt)}</Fact>}
            </>
          ) : (
            <>
              <Fact label="Date">{formatScheduleDate(detail.scheduledDate)}</Fact>
              {/* A digital order has no visit window (docs/digital-service.md): its date is the deadline. */}
              <Fact label="Time">{detail.timeSlot || 'ডেলিভারি ডেডলাইন'}</Fact>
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
        {/* Who took the money: office information, never shown to the customer or the provider (owner, 2026-12-12). */}
        {isStaffViewer && <PaymentReceivedBy orderId={order.id} />}
      </Section>

      {/* Staff: cash the provider paid for this order's due, and who took it (owner, 2026-12-09). */}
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

      {(review || customerRating) && (
        <Section title="Reviews">
          {review && (
            <div className="rounded-[10px] bg-surface p-[10px]">
              <p className="text-[12px] font-medium text-muted">Customer → provider</p>
              <p className="text-[14px] font-semibold text-[#f5a524]">
                {'★'.repeat(review.customerRating)}
                <span className="text-muted">{'★'.repeat(Math.max(0, 5 - review.customerRating))}</span>
              </p>
              {review.reviewComment && <p className="mt-[2px] text-[14px] font-medium text-ink">{review.reviewComment}</p>}
            </div>
          )}
          {customerRating && (
            <div className="mt-[8px] rounded-[10px] bg-surface p-[10px]">
              <p className="text-[12px] font-medium text-muted">Provider → customer</p>
              <p className="text-[14px] font-semibold text-[#f5a524]">
                {'★'.repeat(customerRating.rating)}
                <span className="text-muted">{'★'.repeat(Math.max(0, 5 - customerRating.rating))}</span>
              </p>
              {customerRating.comment && <p className="mt-[2px] text-[14px] font-medium text-ink">{customerRating.comment}</p>}
            </div>
          )}
        </Section>
      )}
    </SidePanelShell>
  );
}
