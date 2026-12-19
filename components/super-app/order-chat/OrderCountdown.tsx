'use client';

import { useEffect, useState } from 'react';
import { useT } from '@/lib/i18n';
import { HugeiconsIcon } from '@hugeicons/react';
import { Clock01Icon } from '@hugeicons/core-free-icons';
import { formatCountdown, hasCountdown, orderCountdown, OrderCountdown as Countdown } from '@/lib/order-countdown';
import { Order } from '@/types/order.types';

/** Re-renders every second. */
export function useSecondTick() {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);
  return now;
}

/** Late: danger red. Less than 2 hours to go: warning amber. Otherwise the soft brand fill. */
const toneClass = (countdown: Countdown) =>
  countdown.isLate ? 'bg-[#fdecec] text-[#d64545]' : countdown.isSoon ? 'bg-[#fff4e5] text-[#b7791f]' : 'bg-secondary/60 text-ink';

function Ticking({ order, variant }: { order: Order; variant: 'header' | 'row' }) {
  const t = useT();
  const now = useSecondTick();
  const countdown = orderCountdown(order, now);
  if (!countdown) return null;
  const time = formatCountdown(countdown.ms);

  if (variant === 'row') {
    return (
      <span title={t(countdown.label)} className={`flex shrink-0 items-center gap-[3px] rounded-full px-[6px] py-[1px] text-[11px] font-semibold tabular-nums ${toneClass(countdown)}`}>
        <HugeiconsIcon icon={Clock01Icon} size={11} />
        {countdown.isLate && `${t('Late')} `}
        {time}
      </span>
    );
  }
  return (
    <span className={`flex shrink-0 items-center gap-[6px] rounded-[10px] px-[10px] py-[6px] text-[13px] font-semibold tabular-nums ${toneClass(countdown)}`}>
      <HugeiconsIcon icon={Clock01Icon} size={16} />
      <span className="hidden sm:inline">{countdown.label}:</span>
      {time}
    </span>
  );
}

/*
 * The order's live countdown, to the second (rules in lib/order-countdown.ts): until it is time to go, until the
 * arrival deadline, of the work time after "I have arrived", or how late. Starts once the order is taken; hidden on hold
 * and when done. `header` sits in the order's top bar, `row` in its sidebar row.
 */
export function OrderCountdown({ order, variant }: { order: Order; variant: 'header' | 'row' }) {
  // Only orders with a countdown run a one-second timer.
  if (!hasCountdown(order)) return null;
  return <Ticking order={order} variant={variant} />;
}
