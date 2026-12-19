'use client';

import { HugeiconsIcon } from '@hugeicons/react';
import { ArrowDown01Icon, ArrowUp01Icon, Delete02Icon, PlusSignIcon } from '@hugeicons/core-free-icons';
import { useT } from '@/lib/i18n';

/** A list of lines an admin writes, in the order the client reads them: add, change, move, remove. */
export function PointListEditor({ points, onChange, addLabel, max = 12 }: { points: string[]; onChange: (points: string[]) => void; addLabel: string; max?: number }) {
  const t = useT();
  const replace = (index: number, text: string) => onChange(points.map((point, at) => (at === index ? text : point)));
  const remove = (index: number) => onChange(points.filter((_, at) => at !== index));
  const move = (index: number, by: number) => {
    const to = index + by;
    if (to < 0 || to >= points.length) return;
    const next = [...points];
    [next[index], next[to]] = [next[to], next[index]];
    onChange(next);
  };

  return (
    <div className="flex flex-col gap-[8px]">
      {points.map((point, index) => (
        <div key={index} className="flex items-start gap-[6px]">
          <textarea
            value={point}
            onChange={(event) => replace(index, event.target.value)}
            rows={2}
            aria-label={`Line ${index + 1}`}
            className="min-w-0 flex-1 rounded-[8px] border border-line bg-white p-[10px] text-[14px] font-medium leading-relaxed text-ink outline-none focus:border-primary"
          />
          <div className="flex shrink-0 flex-col gap-[2px]">
            <IconButton icon={ArrowUp01Icon} label={`Move line ${index + 1} up`} onClick={() => move(index, -1)} isDisabled={index === 0} />
            <IconButton icon={ArrowDown01Icon} label={`Move line ${index + 1} down`} onClick={() => move(index, 1)} isDisabled={index === points.length - 1} />
            <IconButton icon={Delete02Icon} label={`Remove line ${index + 1}`} onClick={() => remove(index)} isDanger />
          </div>
        </div>
      ))}
      {points.length < max && (
        <button
          type="button"
          onClick={() => onChange([...points, ''])}
          className="flex h-[36px] w-fit cursor-pointer items-center gap-[6px] rounded-[10px] border border-chip bg-white px-[12px] text-[13px] font-semibold text-ink hover:bg-surface"
        >
          <HugeiconsIcon icon={PlusSignIcon} size={16} />
          {t(addLabel)}
        </button>
      )}
    </div>
  );
}

function IconButton({ icon, label, onClick, isDisabled, isDanger }: { icon: Parameters<typeof HugeiconsIcon>[0]['icon']; label: string; onClick: () => void; isDisabled?: boolean; isDanger?: boolean }) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={isDisabled}
      aria-label={label}
      title={label}
      className={`flex size-[24px] cursor-pointer items-center justify-center rounded-[6px] hover:bg-surface disabled:cursor-not-allowed disabled:opacity-40 ${isDanger ? 'text-[#d64545]' : 'text-muted'}`}
    >
      <HugeiconsIcon icon={icon} size={14} />
    </button>
  );
}
