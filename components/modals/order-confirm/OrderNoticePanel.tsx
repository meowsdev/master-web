'use client';

import { useMutation } from '@tanstack/react-query';
import { useT } from '@/lib/i18n';
import { toast } from 'sonner';
import { SidePanelShell } from '@/components/modals/SidePanelShell';
import { OrderConfirmNotice, orderConfirmFlowService } from '@/services/order-confirm-flow.service';
import type { ServiceKind } from '@/types/catalog.types';

/*
 * The notice every client reads after confirming an order (owner, 2026-12-17), whether they paid an advance or
 * skipped it: the price, the time and how much work is needed may change once our partner has seen it. The words
 * and the points are an admin's, from Settings, with a list of their own for each kind of service
 * (owner, 2026-12-29): a Digital order shows the digital points, everything else the Home & Field ones.
 *
 * Agreeing is the way on, and that is what is kept on the order; the ✕ only puts the notice away. Either way the
 * order stands, and the order's own details open right after (useOrderDetailsPanel waits for this panel).
 */
export function OrderNoticePanel({ orderId, orderKind, notice, onAgreed, onDismiss }: { orderId: string; orderKind?: ServiceKind; notice: OrderConfirmNotice; onAgreed: () => void; onDismiss: () => void }) {
  const t = useT();
  const points = orderKind === 'DIGITAL' ? notice.digitalPoints : notice.points;
  const agree = useMutation({
    mutationFn: () => orderConfirmFlowService.agree(orderId),
    onSuccess: onAgreed,
    onError: () => toast.error(t('That could not be saved. Please try again.')),
  });

  return (
    <SidePanelShell title={notice.noticeTitle} onClose={onDismiss}>
      <div className="pb-[24px]">
        {/* The lead carries the point and reads first; the points sit under it quieter, so the two never look alike. */}
        <section className="flex flex-col gap-[12px]">
          <p className="text-[15px] font-semibold leading-snug tracking-[-0.2px] text-ink">{notice.noticeLead}</p>
          <ul className="flex flex-col gap-[12px]">
            {points.map((point, index) => (
              <li key={point} className="flex items-start gap-[10px]">
                <span className="chip-soft flex size-[24px] shrink-0 items-center justify-center rounded-full text-[12px] font-semibold text-ink">{index + 1}</span>
                <span className="text-[13px] font-normal leading-relaxed text-muted">{point}</span>
              </li>
            ))}
          </ul>
        </section>

        {/* In the middle, a clear gap below the points: as wide as its words, white with the brand's gradient border. */}
        <div className="mt-[36px] flex justify-center">
          <button
            type="button"
            disabled={agree.isPending}
            onClick={() => agree.mutate()}
            className="h-[40px] w-fit cursor-pointer rounded-[10px] border border-chip bg-white px-[20px] text-[14px] font-semibold text-ink disabled:cursor-not-allowed disabled:text-faint"
          >
            {agree.isPending ? t('Saving...') : notice.agreeLabel}
          </button>
        </div>
      </div>
    </SidePanelShell>
  );
}
