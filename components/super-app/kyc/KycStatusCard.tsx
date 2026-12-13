import { HugeiconsIcon } from '@hugeicons/react';
import { Alert02Icon, CheckmarkBadge01Icon, Clock01Icon } from '@hugeicons/core-free-icons';
import { MyKyc } from '@/services/partner-kyc.service';

export const formatKycDate = (iso: string) => new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'long' });

/** Where the partner's verification stands, and what it means for getting orders. */
export function kycStatusView(info: Pick<MyKyc, 'kyc' | 'canReceiveOrders' | 'graceUntil'>) {
  const status = info.kyc?.status;
  const grace = info.graceUntil && info.canReceiveOrders ? ` You keep getting orders until ${formatKycDate(info.graceUntil)}.` : '';
  if (status === 'APPROVED') return { tone: 'ok' as const, title: 'Verified', text: 'Your identity has been verified.' };
  if (status === 'PENDING') return { tone: 'wait' as const, title: 'Being checked', text: `An admin is looking at your details. Verification finishes within 3 days of submitting. Without verification you get no orders.${grace}` };
  if (status === 'REJECTED') return { tone: 'bad' as const, title: 'Submit again', text: `${info.kyc?.rejectReason ?? 'Fix the details and submit again.'}${grace}` };
  return { tone: 'bad' as const, title: 'Verification pending', text: `Without verification you get no orders. Submit your details; the check finishes within 3 days.${grace}` };
}

const TONE = {
  ok: { box: 'bg-secondary/50 text-ink', icon: CheckmarkBadge01Icon, iconClass: 'text-primary' },
  wait: { box: 'bg-[#fff4e5] text-[#b7791f]', icon: Clock01Icon, iconClass: 'text-[#b7791f]' },
  bad: { box: 'bg-[#fdecec] text-[#d64545]', icon: Alert02Icon, iconClass: 'text-[#d64545]' },
};

export function KycStatusCard({ info }: { info: Pick<MyKyc, 'kyc' | 'canReceiveOrders' | 'graceUntil'> }) {
  const view = kycStatusView(info);
  const tone = TONE[view.tone];
  return (
    <div className={`flex items-start gap-[10px] rounded-[12px] p-[12px] ${tone.box}`}>
      <HugeiconsIcon icon={tone.icon} size={20} className={`mt-[1px] shrink-0 ${tone.iconClass}`} />
      <span className="flex flex-col">
        <span className="text-[14px] font-semibold">{view.title}</span>
        <span className="text-[12px] font-medium leading-relaxed">{view.text}</span>
      </span>
    </div>
  );
}
