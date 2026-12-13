'use client';

import { useState } from 'react';
import { HugeiconsIcon } from '@hugeicons/react';
import { HelpCircleIcon, LockIcon, PencilEdit01Icon, Tick02Icon } from '@hugeicons/core-free-icons';
import { usePartnerLevel } from '@/hooks/usePartnerEarnings';
import type { LevelMetricKey, PartnerLevel, PartnerLevelProgress } from '@/types/partner-earnings.types';
<<<<<<< Updated upstream
import { LEVEL_LABEL, LEVEL_SHORT_LABEL, bnDate, bnNumber } from './earnings-format';
=======
import { LEVEL_LABEL, LEVEL_SHORT_LABEL, formatLongDate, formatNumber } from './earnings-format';
>>>>>>> Stashed changes

import { LoadingState } from '@/components/ui/BrandLoader';
type Metric = PartnerLevelProgress['metrics'][number];

const LEVEL_STEPS: PartnerLevel[] = ['LEVEL_0', 'LEVEL_1', 'LEVEL_2', 'TOP_RATED'];
/** Dots on a level's badge: Level 0 a ring, then one, two and three dots. */
const BADGE_DOTS: Record<PartnerLevel, number> = { LEVEL_0: 0, LEVEL_1: 1, LEVEL_2: 2, TOP_RATED: 3 };
const TARGET_ROWS = [
  { key: 'LEVEL_1', label: 'Level 1 target' },
  { key: 'LEVEL_2', label: 'Level 2 target' },
  { key: 'TOP_RATED', label: 'Top rated target' },
] as const;

const cardClass = 'rounded-[14px] bg-white p-[16px] shadow-[0_1px_6px_rgba(32,41,57,0.12)]';
const inputClass = 'h-[40px] w-full rounded-[8px] border border-chip bg-white px-[10px] text-[14px] font-medium text-ink outline-none focus:border-primary';
const saveButtonClass =
  'h-[40px] cursor-pointer rounded-[10px] bg-primary px-[16px] text-[14px] font-semibold text-white hover:bg-primary/90 disabled:cursor-not-allowed disabled:bg-primary-disabled';
const cancelButtonClass = 'h-[40px] cursor-pointer rounded-[10px] border border-chip bg-white px-[16px] text-[14px] font-semibold text-ink hover:bg-surface';

type TargetValues = Record<'LEVEL_1' | 'LEVEL_2' | 'TOP_RATED', number>;

/**
 * What an admin can do on one partner's Level page: give that partner a level. Without it the page is read-only
 * (the partner's own view). The targets are global and edited in the Levels tab (LevelTargetCards).
 */
export interface LevelAdminControls {
  onSetLevel: (body: { level: PartnerLevel; isLocked: boolean; reason?: string }, done: () => void) => void;
  isSavingLevel: boolean;
}

/** The small pencil button that opens an edit form; only an admin sees it. */
function EditButton({ label, onClick }: { label: string; onClick: () => void }) {
  return (
    <button type="button" onClick={onClick} aria-label={label} title={label} className="flex cursor-pointer items-center gap-[4px] rounded-[8px] px-[6px] py-[4px] text-[13px] font-semibold text-primary hover:bg-secondary/40">
      <HugeiconsIcon icon={PencilEdit01Icon} size={15} strokeWidth={1.8} /> Edit
    </button>
  );
}

/** A score on a bar (success score, rating, response rate) or a count against targets (orders, clients, earnings). */
const METRIC_INFO: Record<LevelMetricKey, { title: string; scale?: { max: number; digits: number; suffix?: string } }> = {
  successScore: { title: 'Success score', scale: { max: 10, digits: 1 } },
  rating: { title: 'Rating', scale: { max: 5, digits: 1 } },
  responseRate: { title: 'Response rate', scale: { max: 100, digits: 0, suffix: '%' } },
  orders: { title: 'Orders' },
  uniqueClients: { title: 'Distinct clients' },
  earnings: { title: 'Income' },
};

function helpText(key: LevelMetricKey, windowDays: number) {
  const days = formatNumber(windowDays);
  switch (key) {
    case 'successScore':
      return `How many of the jobs finished in the last ${days} days went well, out of 10: the job was completed, there was no revision caused by your quality, and the rating was 4★ or more. Cancelling or a dispute after taking a job lowers the score.`;
    case 'rating':
      return 'The average rating of public client reviews, out of 5.';
    case 'responseRate':
      return `Of the new order offers you got in the last ${days} days, what share you answered in time (taking it or not). With no offers at all, this counts as met.`;
    case 'orders':
      return 'Total jobs finished so far.';
    case 'uniqueClients':
      return 'How many distinct clients you have worked for so far.';
    case 'earnings':
      return 'Total net income so far: the bill less the platform commission, tips included.';
  }
}

const formatValue = (key: LevelMetricKey, value: number) => {
  if (key === 'earnings') return `৳${formatNumber(value)}`;
  const scale = METRIC_INFO[key].scale;
  return `${formatNumber(value, scale?.digits ?? 0)}${scale?.suffix ?? ''}`;
};

/** A hexagon badge with the level's dots. Reached levels are filled with the primary color. */
function LevelBadge({ level, size, isReached }: { level: PartnerLevel; size: number; isReached: boolean }) {
  const dots = BADGE_DOTS[level];
  const dotY = 50;
  const dotXs = dots === 1 ? [50] : dots === 2 ? [41, 59] : [36, 50, 64];
  return (
    <svg width={size} height={size} viewBox="0 0 100 100" aria-hidden className="shrink-0">
      <polygon points="50,4 90,27 90,73 50,96 10,73 10,27" className={isReached ? 'fill-primary' : 'fill-muted/40'} />
      <polygon points="50,14 81,32 81,68 50,86 19,68 19,32" className={isReached ? 'fill-secondary' : 'fill-surface'} />
      {dots === 0 ? (
        <circle cx="50" cy={dotY} r="7" className={`fill-none ${isReached ? 'stroke-primary' : 'stroke-muted'}`} strokeWidth="4" />
      ) : (
        dotXs.map((x) => <circle key={x} cx={x} cy={dotY} r="6" className={isReached ? 'fill-primary' : 'fill-muted'} />)
      )}
    </svg>
  );
}

/** Level 0 · Level 1 · Level 2 · Top Rated, joined by a dotted line, with a marker over the level held now. */
function LevelSteps({ current, levels }: { current: PartnerLevel; levels: PartnerLevelProgress['levels'] }) {
  return (
    <ol className="relative mt-[18px] grid grid-cols-4">
      <span className="absolute left-[12.5%] right-[12.5%] top-[30px] border-t-2 border-dotted border-muted/50" aria-hidden />
      {LEVEL_STEPS.map((level) => {
        const isCurrent = level === current;
        const isReached = levels.find((item) => item.level === level)?.isReached ?? false;
        return (
          <li key={level} className="relative flex flex-col items-center" aria-current={isCurrent ? 'step' : undefined}>
            <span className={`h-0 w-0 border-x-[6px] border-t-[8px] border-x-transparent ${isCurrent ? 'border-t-ink' : 'border-t-transparent'}`} aria-hidden />
            <span className="relative mt-[4px] rounded-full bg-white px-[4px]">
              <LevelBadge level={level} size={32} isReached={isReached} />
            </span>
            <span className={`mt-[6px] text-center text-[11px] ${isCurrent ? 'font-semibold text-ink' : 'font-medium text-muted'}`}>{LEVEL_SHORT_LABEL[level]}</span>
          </li>
        );
      })}
    </ol>
  );
}

function QualifiesBox({ label }: { label: string }) {
  return (
    <p className="mt-[14px] flex items-center gap-[8px] rounded-[10px] bg-secondary/40 px-[12px] py-[12px] text-[13px] font-semibold text-ink">
      <HugeiconsIcon icon={Tick02Icon} size={16} strokeWidth={2.5} className="text-primary" />
      {label}
    </p>
  );
}

/** Admin: the three targets of one metric (Level 1, Level 2, Top Rated). A higher level may not need less. */
function TargetsForm({ metricKey, targets, isSaving, onSave, onCancel }: { metricKey: LevelMetricKey; targets: TargetValues; isSaving: boolean; onSave: (values: TargetValues) => void; onCancel: () => void }) {
  const [draft, setDraft] = useState<Record<keyof TargetValues, string>>({
    LEVEL_1: String(targets.LEVEL_1),
    LEVEL_2: String(targets.LEVEL_2),
    TOP_RATED: String(targets.TOP_RATED),
  });
  const values: TargetValues = { LEVEL_1: Number(draft.LEVEL_1), LEVEL_2: Number(draft.LEVEL_2), TOP_RATED: Number(draft.TOP_RATED) };
  const max = METRIC_INFO[metricKey].scale?.max;
  const isNumber = TARGET_ROWS.every(({ key }) => draft[key].trim() !== '' && Number.isFinite(values[key]) && values[key] >= 0 && (max === undefined || values[key] <= max));
  const isInOrder = values.LEVEL_1 <= values.LEVEL_2 && values.LEVEL_2 <= values.TOP_RATED;
  const problem = !isNumber
    ? max === undefined
      ? 'Give a number of 0 or more.'
      : `Give a number between 0 and ${formatNumber(max)}.`
    : !isInOrder
      ? "A higher level's target cannot be lower than the level below it."
      : null;

  return (
    <div className="mt-[14px] rounded-[10px] bg-surface p-[12px]">
      <div className="flex flex-col gap-[10px]">
        {TARGET_ROWS.map((row) => (
          <label key={row.key} className="flex items-center justify-between gap-[12px] text-[13px] font-medium text-ink">
            <span className="shrink-0">{row.label}</span>
            <input
              type="number"
              inputMode="decimal"
              min={0}
              max={max}
              step={metricKey === 'rating' ? 0.1 : metricKey === 'successScore' ? 0.5 : 1}
              value={draft[row.key]}
              onChange={(event) => setDraft((previous) => ({ ...previous, [row.key]: event.target.value }))}
              className={`${inputClass} max-w-[160px]`}
            />
          </label>
        ))}
      </div>
      {problem && <p className="mt-[8px] text-[13px] font-medium text-[#d64545]">{problem}</p>}
<<<<<<< Updated upstream
      <p className="mt-[8px] text-[12px] font-medium text-muted">সব পার্টনারের জন্য এই টার্গেট বদলাবে। পরবর্তী মূল্যায়নে নতুন টার্গেট দিয়ে লেভেল হিসাব হবে।</p>
=======
      <p className="mt-[8px] text-[12px] font-medium text-muted">This target changes for every partner. The next review works out levels against the new target.</p>
>>>>>>> Stashed changes
      <div className="mt-[10px] flex gap-[8px]">
        <button type="button" disabled={problem !== null || isSaving} onClick={() => onSave(values)} className={saveButtonClass}>
          {isSaving ? 'Saving...' : 'Save'}
        </button>
        <button type="button" onClick={onCancel} className={cancelButtonClass}>
          Cancel
        </button>
      </div>
    </div>
  );
}

function MetricCard({ metric, windowDays, goalLabel, qualifiesLabel }: { metric: Metric; windowDays: number; goalLabel: string; qualifiesLabel: string }) {
  const [isHelpOpen, setIsHelpOpen] = useState(false);
  const info = METRIC_INFO[metric.key];
  const scale = info.scale;

  return (
    <section className={cardClass}>
      <div className="flex items-center justify-between gap-[8px]">
        <h5 className="flex items-center gap-[6px] text-[16px] font-semibold text-ink">
          {info.title}
          <button
            type="button"
            onClick={() => setIsHelpOpen((open) => !open)}
            aria-expanded={isHelpOpen}
            aria-label={`What is ${info.title}?`}
            className="flex cursor-pointer items-center text-muted hover:text-ink"
          >
            <HugeiconsIcon icon={HelpCircleIcon} size={17} />
          </button>
        </h5>
        {scale ? (
          <span className="text-[20px] font-semibold text-ink">{metric.value === null ? '-' : formatValue(metric.key, metric.value)}</span>
        ) : (
          <span className="text-[16px] font-semibold text-ink">
            {formatValue(metric.key, metric.value ?? 0)}
            <span className="font-medium text-muted"> / {formatValue(metric.key, metric.target)}</span>
          </span>
        )}
      </div>

      {isHelpOpen && <p className="mt-[8px] rounded-[10px] bg-surface p-[10px] text-[12px] font-medium leading-relaxed text-ink">{helpText(metric.key, windowDays)}</p>}

      {scale ? (
        <>
          <ScaleBar value={metric.value} target={metric.target} max={scale.max} label={info.title} />
          <div className="mt-[14px] flex items-center justify-between border-t border-line pt-[12px] text-[13px]">
            <span className="border-l-2 border-primary pl-[8px] font-medium text-ink">{goalLabel}</span>
            <span className="font-semibold text-ink">{formatValue(metric.key, metric.target)}</span>
          </div>
        </>
      ) : (
        <dl className="mt-[14px] flex flex-col gap-[10px] text-[13px]">
          {TARGET_ROWS.map((row) => (
            <div key={row.key} className="flex items-center justify-between">
              <dt className="font-medium text-muted">{row.label}</dt>
              <dd className="font-semibold text-ink">{formatValue(metric.key, metric.targets[row.key])}</dd>
            </div>
          ))}
        </dl>
      )}

      {metric.isMet && <QualifiesBox label={qualifiesLabel} />}
    </section>
  );
}

/** 0 … max with the filled part up to the value and a marker at the target, labelled under the bar. */
function ScaleBar({ value, target, max, label }: { value: number | null; target: number; max: number; label: string }) {
  const percent = (number: number) => Math.min(100, Math.max(0, (number / max) * 100));
  const targetPercent = percent(target);
  return (
    <div className="mt-[14px]">
      <div className="relative h-[8px] rounded-full bg-surface" role="progressbar" aria-label={label} aria-valuemin={0} aria-valuemax={max} aria-valuenow={value ?? undefined}>
        {value !== null && <div className="h-full rounded-full bg-primary" style={{ width: `${percent(value)}%` }} />}
        <span className="absolute top-[-4px] h-[16px] w-[2px] -translate-x-1/2 rounded-full bg-primary" style={{ left: `${targetPercent}%` }} aria-hidden />
      </div>
      <div className="relative mt-[6px] h-[14px] text-[11px] font-medium text-muted">
        <span className="absolute left-0">{formatNumber(0)}</span>
        <span className="absolute -translate-x-1/2" style={{ left: `${targetPercent}%` }}>{formatNumber(target, 1)}</span>
        <span className="absolute right-0">{formatNumber(max)}</span>
      </div>
    </div>
  );
}

/** Admin: give this partner a level by hand, optionally locked against the monthly evaluation. */
function LevelForm({ data, admin, onClose }: { data: PartnerLevelProgress; admin: LevelAdminControls; onClose: () => void }) {
  const [level, setLevel] = useState<PartnerLevel>(data.level);
  const [isLocked, setIsLocked] = useState(data.isLevelLocked);
  const [reason, setReason] = useState(data.levelLockReason ?? '');
  return (
    <div className="mt-[14px] w-full rounded-[12px] bg-surface p-[14px]">
      <label className="flex flex-col gap-[6px] text-[13px] font-semibold text-ink">
<<<<<<< Updated upstream
        লেভেল
=======
        Level
>>>>>>> Stashed changes
        <select value={level} onChange={(event) => setLevel(event.target.value as PartnerLevel)} className={`${inputClass} cursor-pointer`}>
          {LEVEL_STEPS.map((item) => (
            <option key={item} value={item}>
              {LEVEL_LABEL[item]}
            </option>
          ))}
        </select>
      </label>
      <label className="mt-[12px] flex cursor-pointer items-start gap-[8px] text-[13px] font-medium text-ink">
        <input type="checkbox" checked={isLocked} onChange={(event) => setIsLocked(event.target.checked)} className="mt-[2px] size-[16px] cursor-pointer accent-primary" />
        <span>
          Lock
          <span className="block text-[12px] text-muted">While it is locked the monthly review does not change this level. Unlocked, it is worked out again at the next review.</span>
        </span>
      </label>
      {isLocked && (
        <label className="mt-[12px] flex flex-col gap-[6px] text-[13px] font-semibold text-ink">
<<<<<<< Updated upstream
          কারণ (পার্টনার দেখবেন)
          <input value={reason} maxLength={300} onChange={(event) => setReason(event.target.value)} className={inputClass} placeholder="যেমন: কাজের মান যাচাই করে টপ রেটেড দেওয়া হলো" />
=======
          Reason (the partner sees it)
          <input value={reason} maxLength={300} onChange={(event) => setReason(event.target.value)} className={inputClass} placeholder="For example: top rated after checking the quality of the work" />
>>>>>>> Stashed changes
        </label>
      )}
      <div className="mt-[12px] flex gap-[8px]">
        <button
          type="button"
          disabled={admin.isSavingLevel}
          onClick={() => admin.onSetLevel({ level, isLocked, reason: isLocked ? reason.trim() || undefined : undefined }, onClose)}
          className={saveButtonClass}
        >
          {admin.isSavingLevel ? 'Saving...' : 'Save'}
        </button>
        <button type="button" onClick={onClose} className={cancelButtonClass}>
          Cancel
        </button>
      </div>
    </div>
  );
}

/*
 * The Level page: the level held as a badge, the four levels in a row, and a card for each of the six numbers that
 * decide the level (success score, rating, response rate on a bar; orders, different clients and earnings against
 * each level's target). The partner sees it read-only; an admin sees the same page with edit buttons.
 */
export function LevelView({ data, admin }: { data: PartnerLevelProgress; admin?: LevelAdminControls }) {
  const [isEditingLevel, setIsEditingLevel] = useState(false);
  // At Top Rated there is no next level: the targets shown are the ones that keep it.
  const goalLabel = data.nextLevel ? 'Needed for the next level' : 'Needed to stay top rated';
  const qualifiesLabel = data.nextLevel ? 'Qualifies for the next level' : 'Qualifies to stay top rated';

  return (
    <div className="pb-[24px]">
      <div className="flex flex-col items-center pt-[4px]">
        <LevelBadge level={data.level} size={92} isReached />
        <p className="mt-[8px] flex items-center gap-[6px] text-[20px] font-semibold text-ink">
          {LEVEL_LABEL[data.level]}
          {data.isLevelLocked && (
            <span title="Locked by an admin" className="flex text-muted">
              <HugeiconsIcon icon={LockIcon} size={16} />
            </span>
          )}
        </p>
        <p className="text-[12px] font-medium text-muted">Next review: {formatLongDate(data.nextEvaluationAt)}</p>
        {admin && !isEditingLevel && (
          <span className="mt-[6px]">
            <EditButton label="Edit the level" onClick={() => setIsEditingLevel(true)} />
          </span>
        )}
        {admin && isEditingLevel && <LevelForm data={data} admin={admin} onClose={() => setIsEditingLevel(false)} />}
      </div>

      <LevelSteps current={data.level} levels={data.levels} />

      {data.isLevelLocked && (
        <p className="mt-[16px] rounded-[12px] border border-secondary bg-white p-[12px] text-[13px] font-medium text-ink">
          An admin set this level; the monthly review does not change it.
          {data.levelLockReason && <span className="mt-[4px] block text-muted">Reason: {data.levelLockReason}</span>}
        </p>
      )}

      {!data.isLevelLocked && data.projectedLevel !== data.level && (
        <p className="mt-[16px] rounded-[12px] border border-secondary bg-white p-[12px] text-[13px] font-medium text-ink">
          As things stand, the next review puts the level at <span className="font-semibold">{LEVEL_LABEL[data.projectedLevel]}</span>.
        </p>
      )}

      <h4 className="mb-[12px] mt-[24px] text-[18px] font-semibold text-ink">Performance</h4>
      <div className="flex flex-col gap-[14px]">
        {data.metrics.map((metric) => (
          <MetricCard key={metric.key} metric={metric} windowDays={data.windowDays} goalLabel={goalLabel} qualifiesLabel={qualifiesLabel} />
        ))}
      </div>

      <p className="mt-[16px] text-[12px] font-medium leading-relaxed text-muted">
        The level is set on the 1st of each month. All six conditions must be met to move up a level. The success score and the response rate are worked out from the last {formatNumber(data.windowDays)} days of work; the rest are totals so far.
      </p>
    </div>
  );
}

/** One metric's card in the global target editor: the three level targets, with Edit for an admin. */
function TargetCard({ metricKey, targets, windowDays, canEdit, isSaving, onSave }: { metricKey: LevelMetricKey; targets: TargetValues; windowDays: number; canEdit: boolean; isSaving: boolean; onSave: (values: TargetValues, done: () => void) => void }) {
  const [isHelpOpen, setIsHelpOpen] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const info = METRIC_INFO[metricKey];
  return (
    <section className={cardClass}>
      <div className="flex items-center justify-between gap-[8px]">
        <h5 className="flex items-center gap-[6px] text-[16px] font-semibold text-ink">
          {info.title}
          <button type="button" onClick={() => setIsHelpOpen((open) => !open)} aria-expanded={isHelpOpen} aria-label={`What is ${info.title}?`} className="flex cursor-pointer items-center text-muted hover:text-ink">
            <HugeiconsIcon icon={HelpCircleIcon} size={17} />
          </button>
        </h5>
        {canEdit && !isEditing && <EditButton label={`Edit the target for ${info.title}`} onClick={() => setIsEditing(true)} />}
      </div>
      {isHelpOpen && <p className="mt-[8px] rounded-[10px] bg-surface p-[10px] text-[12px] font-medium leading-relaxed text-ink">{helpText(metricKey, windowDays)}</p>}
      {isEditing ? (
        <TargetsForm metricKey={metricKey} targets={targets} isSaving={isSaving} onCancel={() => setIsEditing(false)} onSave={(values) => onSave(values, () => setIsEditing(false))} />
      ) : (
        <dl className="mt-[14px] flex flex-col gap-[10px] text-[13px]">
          {TARGET_ROWS.map((row) => (
            <div key={row.key} className="flex items-center justify-between">
              <dt className="font-medium text-muted">{row.label}</dt>
              <dd className="font-semibold text-ink">{formatValue(metricKey, targets[row.key])}</dd>
            </div>
          ))}
        </dl>
      )}
    </section>
  );
}

const METRIC_ORDER: LevelMetricKey[] = ['successScore', 'rating', 'responseRate', 'orders', 'uniqueClients', 'earnings'];

/*
 * The global level targets (one table for every partner), in the same cards as the Level page. An admin edits a
 * metric's three targets at once; everyone else reads them.
 */
export function LevelTargetCards({
  table,
  windowDays,
  canEdit,
  isSaving,
  onSave,
}: {
  table: Record<'LEVEL_1' | 'LEVEL_2' | 'TOP_RATED', Record<LevelMetricKey, number>>;
  windowDays: number;
  canEdit: boolean;
  isSaving: boolean;
  onSave: (metric: LevelMetricKey, values: TargetValues, done: () => void) => void;
}) {
  return (
    <div className="flex flex-col gap-[14px]">
      {METRIC_ORDER.map((key) => (
        <TargetCard
          key={key}
          metricKey={key}
          targets={{ LEVEL_1: table.LEVEL_1[key], LEVEL_2: table.LEVEL_2[key], TOP_RATED: table.TOP_RATED[key] }}
          windowDays={windowDays}
          canEdit={canEdit}
          isSaving={isSaving}
          onSave={(values, done) => onSave(key, values, done)}
        />
      ))}
    </div>
  );
}

/** A level's small hexagon and name, for lists. */
export function LevelChip({ level, isLocked }: { level: PartnerLevel; isLocked?: boolean }) {
  return (
    <span className="flex shrink-0 items-center gap-[4px] text-[12px] font-semibold text-ink">
      <LevelBadge level={level} size={20} isReached={level !== 'LEVEL_0'} />
      {LEVEL_SHORT_LABEL[level]}
      {isLocked && (
        <span title="Locked by an admin" className="flex text-muted">
          <HugeiconsIcon icon={LockIcon} size={13} />
        </span>
      )}
    </span>
  );
}

/**
<<<<<<< Updated upstream
 * A partner's level as people see it on a profile: the badge and the full name ("টপ রেটেড পার্টনার") on the soft
 * brand tint. `small` fits the sidebar header under the name.
 */
/** The small pill (the partner's own header) shows just the level's name, without "পার্টনার" on the end. */
const PILL_SMALL_LABEL: Record<PartnerLevel, string> = {
  LEVEL_0: 'নতুন পার্টনার',
  LEVEL_1: 'লেভেল 1',
  LEVEL_2: 'লেভেল 2',
  TOP_RATED: 'টপ রেটেড',
=======
 * A partner's level as people see it on a profile: the badge and the full name ("Top rated partner") on the soft
 * brand tint. `small` fits the sidebar header under the name.
 */
/** The small pill (the partner's own header) shows just the level's name, without "partner" on the end. */
const PILL_SMALL_LABEL: Record<PartnerLevel, string> = {
  LEVEL_0: 'New partner',
  LEVEL_1: 'Level 1',
  LEVEL_2: 'Level 2',
  TOP_RATED: 'Top rated',
>>>>>>> Stashed changes
};

export function LevelPill({ level, small = false }: { level: PartnerLevel; small?: boolean }) {
  return (
    <span
<<<<<<< Updated upstream
      title="পার্টনারের লেভেল"
=======
      title="Partner level"
>>>>>>> Stashed changes
      className={`inline-flex shrink-0 items-center rounded-full chip-soft font-semibold text-ink ${
        small ? 'gap-[4px] px-[7px] py-[1px] text-[11px]' : 'gap-[6px] px-[10px] py-[3px] text-[13px]'
      }`}
    >
      <LevelBadge level={level} size={small ? 14 : 18} isReached />
      {small ? PILL_SMALL_LABEL[level] : LEVEL_LABEL[level]}
    </span>
  );
}

<<<<<<< Updated upstream
/* The partner's own "লেভেল" tab. */
=======
/* The partner's own "Level" tab. */
>>>>>>> Stashed changes
export function LevelTab({ userId }: { userId: string }) {
  const { data, isLoading, isError } = usePartnerLevel(userId, true);
  if (isLoading) return <LoadingState />;
  if (isError || !data) return <p className="text-[14px] font-medium text-[#d64545]">The level could not be loaded.</p>;
  return <LevelView data={data} />;
}
