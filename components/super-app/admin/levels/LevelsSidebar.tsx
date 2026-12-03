'use client';

import { ReactNode, useMemo, useState } from 'react';
import { HugeiconsIcon, IconSvgElement } from '@hugeicons/react';
import { ArrowRight01Icon, Calculator01Icon, LegalDocument01Icon, RankingIcon, Target02Icon } from '@hugeicons/core-free-icons';
import { useStaffPermissions } from '@/hooks/useStaffPermissions';
import { useLevelProviders, useRunLevelEvaluation, useSetLevelForMany } from '@/hooks/useProviderLevelAdmin';
import { OrderPanelKind, useOrderPanelStore } from '@/store/useOrderPanelStore';
import type { User } from '@/types/auth.types';
import type { ProviderLevel } from '@/types/provider-earnings.types';
import { CustomerSidebarTop } from '../../CustomerSidebarTop';
import { SupportAvatar } from '../../support/SupportAvatar';
import { StaffSidebarHeader } from '../AdminProfileHeader';
import { LEVEL_SHORT_LABEL as LEVEL_LABEL, bnNumber } from '../../provider/earnings/earnings-format';
import { LevelChip } from '../../provider/earnings/LevelTab';

const LEVELS: ProviderLevel[] = ['LEVEL_0', 'LEVEL_1', 'LEVEL_2', 'TOP_RATED'];
const LOCKED_FILTER = 'লক করা';
/** The sidebar adds its own "All" chip first. */
const FILTERS = [...LEVELS.map((level) => LEVEL_LABEL[level]), LOCKED_FILTER];
// Chips and the select use the short names ("নতুন", "লেভেল ১"...): the tab already says these are providers.

const primaryButton =
  'h-[40px] cursor-pointer rounded-[10px] bg-primary px-[16px] text-[14px] font-semibold text-white hover:bg-primary/90 disabled:cursor-not-allowed disabled:bg-primary-disabled';
const secondaryButton = 'h-[40px] cursor-pointer rounded-[10px] border border-chip bg-white px-[16px] text-[14px] font-semibold text-ink hover:bg-surface';
const inputClass = 'h-[40px] w-full rounded-[8px] border border-chip bg-white px-[10px] text-[14px] font-medium text-ink outline-none focus:border-primary';

/*
 * Levels: every provider's level in one place, laid out top to bottom in the order an admin needs it:
 * 1. Settings, one row each with a line saying what it is for (targets, who gets orders first, provider terms).
 * 2. When levels change (the 1st of every month) and a confirmed "work them out now".
 * 3. The list, filtered by the chips (with counts). A row opens that provider's Level page on the right.
 *    "একসাথে লেভেল দিন" turns on checkboxes to give many providers one level at once.
 * Shown in the providers tab ("চ্যাট | লেভেল"), or as its own rail tab for staff who cannot chat with providers.
 */
export function LevelsSidebar({ user, onOpened, onOpenAuth, topSlot }: { user: User; onOpened: () => void; onOpenAuth: () => void; topSlot?: ReactNode }) {
  const { canManageLevels, canReviewKyc } = useStaffPermissions();
  const openPanel = useOrderPanelStore((state) => state.open);
  const openKind = useOrderPanelStore((state) => state.kind);
  const openTarget = useOrderPanelStore((state) => state.orderId);
  const { data: providers = [], isLoading, isError } = useLevelProviders(user.id);
  const run = useRunLevelEvaluation(user.id);
  const setMany = useSetLevelForMany(user.id);

  const [searchQuery, setSearchQuery] = useState('');
  const [filter, setFilter] = useState<string>('All');
  /** Ticking boxes is a mode of its own, so the plain list is not cluttered with checkboxes. */
  const [isBulkMode, setIsBulkMode] = useState(false);
  const [selected, setSelected] = useState<Set<string>>(new Set());

  // How many providers each chip holds, shown on the chip ("লেভেল ০ (3)").
  const chipCounts = useMemo(() => {
    const counts: Record<string, number> = { All: providers.length, [LOCKED_FILTER]: 0 };
    LEVELS.forEach((level) => (counts[LEVEL_LABEL[level]] = 0));
    providers.forEach((row) => {
      counts[LEVEL_LABEL[row.level]] = (counts[LEVEL_LABEL[row.level]] ?? 0) + 1;
      if (row.isLevelLocked) counts[LOCKED_FILTER] += 1;
    });
    return counts;
  }, [providers]);

  const open = (target: string | null, kind: OrderPanelKind) => {
    openPanel(target, kind);
    onOpened();
  };
  const [bulkLevel, setBulkLevel] = useState<ProviderLevel>('LEVEL_1');
  const [bulkLocked, setBulkLocked] = useState(true);
  const [bulkReason, setBulkReason] = useState('');

  const visible = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    return providers
      .filter((row) => (filter === 'All' ? true : filter === LOCKED_FILTER ? row.isLevelLocked : LEVEL_LABEL[row.level] === filter))
      .filter((row) => !query || `${row.name} ${row.mobileNumber}`.toLowerCase().includes(query));
  }, [providers, filter, searchQuery]);

  const allVisibleSelected = visible.length > 0 && visible.every((row) => selected.has(row.userId));
  const toggle = (userId: string) =>
    setSelected((previous) => {
      const next = new Set(previous);
      if (next.has(userId)) next.delete(userId);
      else next.add(userId);
      return next;
    });
  const toggleAllVisible = () =>
    setSelected((previous) => {
      const next = new Set(previous);
      visible.forEach((row) => (allVisibleSelected ? next.delete(row.userId) : next.add(row.userId)));
      return next;
    });

  const applyBulk = () =>
    setMany.mutate(
      { userIds: [...selected], level: bulkLevel, isLocked: bulkLocked, reason: bulkLocked ? bulkReason.trim() || undefined : undefined },
      {
        onSuccess: () => {
          setSelected(new Set());
          setBulkReason('');
          setIsBulkMode(false);
        },
      },
    );

  return (
    <>
      <CustomerSidebarTop
        isAuthenticated
        user={user}
        onOpenAuth={onOpenAuth}
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        onSearchFocus={() => {}}
        onSearchBlur={() => {}}
        activeFilterChip={filter}
        onSelectFilterChip={setFilter}
        categoryNames={FILTERS}
        chipCounts={chipCounts}
        topSlot={topSlot}
        isSearchCollapsed={false}
        searchPlaceholder="প্রোভাইডার বা নম্বর দিয়ে খুঁজুন..."
        profileSlot={<StaffSidebarHeader user={user} />}
      />

      <div className="min-h-0 flex-1 overflow-y-auto px-[16px] pb-[8px]">
        {/* Settings: one row per page, each saying in one line what it is for. */}
        <section className="mt-[4px] overflow-hidden rounded-[14px] border border-line bg-white">
          <p className="px-[14px] pb-[4px] pt-[12px] text-[12px] font-semibold text-muted">সেটিংস (সব প্রোভাইডারের জন্য একটাই)</p>
          <SettingRow
            icon={Target02Icon}
            title={canManageLevels ? 'লেভেলের টার্গেট' : 'লেভেলের টার্গেট (দেখুন)'}
            hint="কোন লেভেলে উঠতে কত কাজ, রেটিং ইত্যাদি লাগবে"
            isOpen={openKind === 'adminLevelTargets'}
            onClick={() => open('targets', 'adminLevelTargets')}
          />
          {/* Admin only: who gets new orders first (the backend allows only ADMIN too). */}
          {canManageLevels && (
            <SettingRow
              icon={RankingIcon}
              title="অর্ডার বণ্টনের নিয়ম"
              hint="নতুন অর্ডার কোন প্রোভাইডার আগে পাবেন"
              isOpen={openKind === 'adminDispatchRanking'}
              onClick={() => open(null, 'adminDispatchRanking')}
            />
          )}
          {/* Admin only: the terms providers accept (the backend allows only ADMIN to publish). */}
          {canReviewKyc && (
            <SettingRow
              icon={LegalDocument01Icon}
              title="প্রোভাইডারের শর্তাবলি"
              hint="যে নিয়ম মেনে প্রোভাইডার কাজ করতে রাজি হন"
              isOpen={openKind === 'adminProviderTerms'}
              onClick={() => open(null, 'adminProviderTerms')}
            />
          )}
        </section>

        {/* When levels change, and the manual "work them out now". */}
        <div className="mt-[8px] flex items-center gap-[10px] rounded-[14px] bg-secondary/30 px-[14px] py-[10px]">
          <HugeiconsIcon icon={Calculator01Icon} size={20} strokeWidth={1.8} className="shrink-0 text-primary" />
          <p className="min-w-0 flex-1 text-[12px] font-medium leading-[1.45] text-muted">
            প্রতি মাসের ১ তারিখে লেভেল নিজে থেকে হিসাব হয়। লক করা লেভেল বদলায় না।
          </p>
          {canManageLevels && (
            <button
              type="button"
              disabled={run.isPending}
              onClick={() => {
                if (window.confirm('টার্গেট অনুযায়ী এখনই সব প্রোভাইডারের লেভেল আবার হিসাব হবে (লক করাগুলো বাদে)। চালাবেন?')) run.mutate();
              }}
              className="h-[32px] shrink-0 cursor-pointer rounded-[10px] border border-chip bg-white px-[10px] text-[12px] font-semibold text-ink hover:bg-surface disabled:cursor-not-allowed"
            >
              {run.isPending ? 'হিসাব হচ্ছে...' : 'এখনই হিসাব'}
            </button>
          )}
        </div>

        {/* The list: who is where. A row opens that provider's level page; bulk change only on request. */}
        <div className="mt-[12px] flex items-center justify-between gap-[8px] px-[4px]">
          <p className="text-[13px] font-semibold text-ink">
            প্রোভাইডার ({bnNumber(visible.length)})
          </p>
          {canManageLevels && providers.length > 0 && (
            <button
              type="button"
              onClick={() => {
                setIsBulkMode((on) => !on);
                setSelected(new Set());
              }}
              className="h-[32px] cursor-pointer rounded-[10px] px-[10px] text-[12px] font-semibold text-primary hover:bg-surface"
            >
              {isBulkMode ? 'বাতিল' : 'একসাথে লেভেল দিন'}
            </button>
          )}
        </div>
        <p className="px-[4px] pb-[4px] text-[12px] font-medium text-muted">
          {isBulkMode ? 'যাদের লেভেল বদলাবেন, টিক দিন। নিচে লেভেল বেছে সেভ করুন।' : 'কারো নামে চাপুন: ডানে তার লেভেল, অগ্রগতি আর লেভেল বদলানোর অপশন খুলবে।'}
        </p>

        {isBulkMode && visible.length > 0 && (
          <label className="flex cursor-pointer items-center gap-[8px] px-[10px] py-[8px] text-[13px] font-semibold text-ink">
            <input type="checkbox" checked={allVisibleSelected} onChange={toggleAllVisible} className="size-[16px] cursor-pointer accent-primary" />
            দেখানো সবাইকে নির্বাচন ({bnNumber(visible.length)})
          </label>
        )}

        {isLoading && <p className="p-[16px] text-center text-[14px] font-medium text-muted">লোড হচ্ছে...</p>}
        {isError && <p className="p-[16px] text-center text-[14px] font-medium text-[#d64545]">প্রোভাইডার লিস্ট লোড করা যায়নি।</p>}
        {!isLoading && visible.length === 0 && <p className="p-[24px] text-center text-[14px] font-medium text-muted">এই ফিল্টারে কেউ নেই।</p>}

        {visible.map((row) => {
          const isOpen = openKind === 'adminProviderLevel' && openTarget === row.userId;
          return (
            <div key={row.userId} className={`flex items-center gap-[10px] rounded-[12px] p-[10px] transition-colors hover:bg-surface ${isOpen ? 'bg-surface' : ''}`}>
              {isBulkMode && (
                <input
                  type="checkbox"
                  checked={selected.has(row.userId)}
                  onChange={() => toggle(row.userId)}
                  aria-label={`${row.name} নির্বাচন`}
                  className="size-[16px] shrink-0 cursor-pointer accent-primary"
                />
              )}
              <button
                type="button"
                onClick={() => {
                  openPanel(row.userId, 'adminProviderLevel');
                  onOpened();
                }}
                className="flex min-w-0 flex-1 cursor-pointer items-center gap-[12px] text-left"
              >
                <SupportAvatar name={row.name} photo={row.profilePhoto} />
                <span className="flex min-w-0 flex-1 flex-col gap-[2px]">
                  <span className="flex items-center justify-between gap-[8px]">
                    <span className="truncate text-[15px] font-semibold tracking-[-0.3px] text-ink">{row.name}</span>
                    <LevelChip level={row.level} isLocked={row.isLevelLocked} />
                  </span>
                  <span className="flex min-w-0 items-center gap-[6px]">
                    <span className="truncate text-[12px] font-medium text-muted">
                      {row.mobileNumber} · {bnNumber(row.totalCompletedOrders)} কাজ{row.rating > 0 ? ` · ★ ${bnNumber(row.rating, 1)}` : ''}
                    </span>
                    {/* Working from before KYC, still in the grace period: they get orders but must verify. */}
                    {row.isKycApproved === false && (
                      <span className="shrink-0 rounded-full bg-[#fff4e5] px-[6px] py-[1px] text-[11px] font-semibold text-[#b7791f]">KYC বাকি</span>
                    )}
                  </span>
                </span>
              </button>
            </div>
          );
        })}
      </div>

      {isBulkMode && selected.size > 0 && (
        <div className="shrink-0 border-t border-line bg-white px-[16px] py-[12px]">
          <p className="text-[13px] font-semibold text-ink">{bnNumber(selected.size)} জন নির্বাচিত: একসাথে লেভেল দিন</p>
          <div className="mt-[8px] flex gap-[8px]">
            <select value={bulkLevel} onChange={(event) => setBulkLevel(event.target.value as ProviderLevel)} className={`${inputClass} cursor-pointer`} aria-label="লেভেল">
              {LEVELS.map((level) => (
                <option key={level} value={level}>
                  {LEVEL_LABEL[level]}
                </option>
              ))}
            </select>
            <label className="flex shrink-0 cursor-pointer items-center gap-[6px] text-[13px] font-medium text-ink">
              <input type="checkbox" checked={bulkLocked} onChange={(event) => setBulkLocked(event.target.checked)} className="size-[16px] cursor-pointer accent-primary" />
              লক
            </label>
          </div>
          {bulkLocked && (
            <input value={bulkReason} maxLength={300} onChange={(event) => setBulkReason(event.target.value)} placeholder="কারণ (প্রোভাইডার দেখবেন, ঐচ্ছিক)" className={`${inputClass} mt-[8px]`} />
          )}
          <p className="mt-[6px] text-[12px] font-medium text-muted">
            {bulkLocked ? 'লক থাকলে মাসিক হিসাবে এই লেভেল বদলাবে না।' : 'লক ছাড়া দিলে পরবর্তী মূল্যায়নে আবার হিসাব হবে (আগের লকও খুলে যাবে)।'}
          </p>
          <div className="mt-[8px] flex gap-[8px]">
            <button type="button" disabled={setMany.isPending} onClick={applyBulk} className={primaryButton}>
              {setMany.isPending ? 'সেভ হচ্ছে...' : 'সেভ করুন'}
            </button>
            <button type="button" onClick={() => setSelected(new Set())} className={secondaryButton}>
              বাতিল
            </button>
          </div>
        </div>
      )}
    </>
  );
}

/** One settings page: icon, name, one line on what it is for, and an arrow. Highlighted while its panel is open. */
function SettingRow({ icon, title, hint, isOpen, onClick }: { icon: IconSvgElement; title: string; hint: string; isOpen: boolean; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`flex w-full cursor-pointer items-center gap-[12px] border-t border-line px-[14px] py-[10px] text-left transition-colors first-of-type:border-t-0 ${isOpen ? 'bg-surface' : 'hover:bg-surface/60'}`}
    >
      <span className="flex size-[36px] shrink-0 items-center justify-center rounded-full chip-soft text-ink">
        <HugeiconsIcon icon={icon} size={18} strokeWidth={1.8} />
      </span>
      <span className="flex min-w-0 flex-1 flex-col">
        <span className="truncate text-[14px] font-semibold text-ink">{title}</span>
        <span className="truncate text-[12px] font-medium text-muted">{hint}</span>
      </span>
      <HugeiconsIcon icon={ArrowRight01Icon} size={18} strokeWidth={1.8} className="shrink-0 text-muted" />
    </button>
  );
}
