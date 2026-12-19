import { Order, isSettled } from '@/types/order.types';
import { PaymentSummaryCard } from '../order-chat/PaymentSummaryCard';
import { useT } from '@/lib/i18n';

/* The partner's view of the payment: a waiting note while the client has not paid, then the bill / tip / total card. */
export function PartnerPaymentNote({ order, viewer = 'PARTNER' }: { order: Order; viewer?: 'PARTNER' | 'ADMIN' }) {
  const t = useT();
  if (!isSettled(order)) return null;

  const isWaiting = order.paymentMode === 'ONLINE' && order.confirmationStatus === 'PENDING';
  if (!isWaiting) return <PaymentSummaryCard order={order} viewer={viewer} />;

  return (
    <p className="ml-auto max-w-[460px] rounded-[16px] bg-[#fff4d6] px-[14px] py-[10px] text-[14px] font-semibold text-ink">
      {t('Waiting for the client to pay online...')}
    </p>
  );
}
