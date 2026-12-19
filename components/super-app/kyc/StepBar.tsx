'use client';

import { STEPS, STEP_NUMBERS } from './kyc-draft';
import { useT } from '@/lib/i18n';

/* 1 ─ 2 ─ 3 ─ 4: done steps show a tick and can be reopened; later steps stay shut until the ones before are complete. */
export function StepBar({
  current,
  isDone,
  canOpen,
  onOpen,
  steps = STEPS,
}: {
  current: number;
  isDone: (index: number) => boolean;
  canOpen: (index: number) => boolean;
  onOpen: (index: number) => void;
  /** The four labels to draw; a digital partner's third step is a different one (docs/digital-service.md). */
  steps?: readonly string[];
}) {
  const t = useT();
  return (
    <ol className="mt-[16px] flex items-start">
      {steps.map((label, index) => {
        const isCurrent = index === current;
        const done = isDone(index);
        const isOpenable = !isCurrent && canOpen(index);
        return (
          <li key={label} className="flex flex-1 flex-col items-center">
            <div className="flex w-full items-center">
              <span className={`h-[2px] flex-1 ${index === 0 ? 'opacity-0' : index <= current ? 'bg-primary' : 'bg-line'}`} />
              <button
                type="button"
                disabled={!isOpenable}
                onClick={() => onOpen(index)}
                aria-current={isCurrent ? 'step' : undefined}
                aria-label={`${t('Step')} ${STEP_NUMBERS[index]}: ${t(label)}`}
                className={`flex size-[28px] shrink-0 items-center justify-center rounded-full text-[12px] font-semibold transition-colors ${
                  done ? 'bg-primary text-white' : isCurrent ? 'border border-chip bg-white text-ink' : 'border border-line bg-white text-faint'
                } ${isOpenable ? 'cursor-pointer' : 'cursor-default'}`}
              >
                {done ? '✓' : STEP_NUMBERS[index]}
              </button>
              <span className={`h-[1px] flex-1 ${index === steps.length - 1 ? 'opacity-0' : index < current ? 'bg-primary' : 'bg-line'}`} />
            </div>
            <span className={`mt-[8px] text-center text-[11px] leading-[14px] ${isCurrent ? 'font-semibold text-ink' : 'font-medium text-faint'}`}>{t(label)}</span>
          </li>
        );
      })}
    </ol>
  );
}
