'use client';

import { ReactNode, useMemo, useState } from 'react';
import { HugeiconsIcon, IconSvgElement } from '@hugeicons/react';
import { ArrowRight01Icon, Calculator01Icon, LegalDocument01Icon, RankingIcon, Target02Icon } from '@hugeicons/core-free-icons';
import { useStaffPermissions } from '@/hooks/useStaffPermissions';
import { useLevelPartners, useRunLevelEvaluation, useSetLevelForMany } from '@/hooks/usePartnerLevelAdmin';
import { OrderPanelKind, useOrderPanelStore } from '@/store/useOrderPanelStore';
import type { User } from '@/types/auth.types';
import type { PartnerLevel } from '@/types/partner-earnings.types';
import { ClientSidebarTop } from '../../ClientSidebarTop';
import { SupportAvatar } from '../../support/SupportAvatar';
import { StaffSidebarHeader } from '../AdminProfileHeader';
import { LEVEL_SHORT_LABEL as LEVEL_LABEL, formatNumber } from '../../partner/earnings/earnings-format';
import { LevelChip } from '../../partner/earnings/LevelTab';

import { LoadingState } from '@/components/ui/BrandLoader';
import { SidebarEmpty, SidebarError, SidebarScroll } from '../../SidebarList';
import { useT } from '@/lib/i18n';
const LEVELS: PartnerLevel[] = ['LEVEL_0', 'LEVEL_1', 'LEVEL_2', 'TOP_RATED'];
const LOCKED_FILTER = 'Locked';
/** The sidebar adds its own "All" chip first. */
const FILTERS = [...LEVELS.map((level) => LEVEL_LABEL[level]), LOCKED_FILTER];
// Chips and the select use the short names ("New", "Level 1"...): the tab already says these are partners.

const primaryButton =
  'h-[40px] cursor-pointer rounded-[10px] bg-primary px-[16px] text-[14px] font-semibold text-white hover:bg-primary/90 disabled:cursor-not-allowed disabled:bg-primary-disabled';
const secondaryButton = 'h-[40px] cursor-pointer rounded-[10px] border border-chip bg-white px-[16px] text-[14px] font-semibold text-ink hover:bg-surface';
const inputClass = 'h-[40px] w-full rounded-[8px] border border-chip bg-white px-[10px] text-[14px] font-medium text-ink outline-none focus:border-primary';

/*
 * Levels: every partner's level in one place, laid out top to bottom in the order an admin needs it:
 * 1. Settings, one row each with a line saying what it is for (targets, who gets orders first, partner terms).
 * 2. When levels change (the 1st of every month) and a confirmed "work them out now".
 * 3. The list, filtered by the chips (with counts). A row opens that partner's Level page on the right.
 *    "Set levels together" turns on checkboxes to give many partners one level at once.
 * Shown in the partners tab ("Chat | Level"), or as its own rail tab for staff who cannot chat with partners.
 */
export function LevelsSidebar({ user, onOpened, onOpenAuth, topSlot }: { user: User; onOpened: () => void; onOpenAuth: () => void; topSlot?: ReactNode }) {
  const t = useT();
  const { canManageLevels, canReviewKyc } = useStaffPermissions();
  const openPanel = useOrderPanelStore((state) => state.open);
  const openKind = useOrderPanelStore((state) => state.kind);
  const openTarget = useOrderPanelStore((state) => state.orderId);
  const { data: partners = [], isLoading, isError } = useLevelPartners(user.id);
  const run = useRunLevelEvaluation(user.id);
  const setMany = useSetLevelForMany(user.id);

  const [searchQuery, setSearchQuery] = useState('');
  const [filter, setFilter] = useState<string>('All');
  /** Ticking boxes is a mode of its own, so the plain list is not cluttered with checkboxes. */
  const [isBulkMode, setIsBulkMode] = useState(false);
  const [selected, setSelected] = useState<Set<string>>(new Set());

  // How many partners each chip holds, shown on the chip ("Level 0 (3)").
  const chipCounts = useMemo(() => {
    const counts: Record<string, number> = { All: partners.length, [LOCKED_FILTER]: 0 };
    LEVELS.forEach((level) => (counts[LEVEL_LABEL[level]] = 0));
    partners.forEach((row) => {
      counts[LEVEL_LABEL[row.level]] = (counts[LEVEL_LABEL[row.level]] ?? 0) + 1;
      if (row.isLevelLocked) counts[LOCKED_FILTER] += 1;
    });
    return counts;
  }, [partners]);

  const open = (target: string | null, kind: OrderPanelKind) => {
    openPanel(target, kind);
    onOpened();
  };
  const [bulkLevel, setBulkLevel] = useState<PartnerLevel>('LEVEL_1');
  const [bulkLocked, setBulkLocked] = useState(true);
  const [bulkReason, setBulkReason] = useState('');

  const visible = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    return partners
      .filter((row) => (filter === 'All' ? true : filter === LOCKED_FILTER ? row.isLevelLocked : LEVEL_LABEL[row.level] === filter))
      .filter((row) => !query || `${row.name} ${row.mobileNumber}`.toLowerCase().includes(query));
  }, [partners, filter, searchQuery]);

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
      <ClientSidebarTop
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
        searchPlaceholder={t('Search by partner or number...')}
        profileSlot={<StaffSidebarHeader user={user} />}
      />

      <SidebarScroll>
        {/* Settings: one row per page, each saying in one line what it is for. */}
        <section className="mt-[4px] overflow-hidden rounded-[14px] border border-line bg-white">
          <p className="px-[14px] pb-[4px] pt-[12px] text-[12px] font-semibold text-muted">{t('Settings (one set for every partner)')}</p>
          <SettingRow
            icon={Target02Icon}
            title={canManageLevels ? t('Level targets') : t('Level targets (view)')}
            hint={t('How many jobs, what rating and so on each level needs')}
            isOpen={openKind === 'adminLevelTargets'}
            onClick={() => open('targets', 'adminLevelTargets')}
          />
          {/* Admin only: who gets new orders first (the backend allows only ADMIN too). */}
          {canManageLevels && (
            <SettingRow
              icon={RankingIcon}
              title={t('How orders are shared out')}
              hint={t('Which partner gets a new order first')}
              isOpen={openKind === 'adminDispatchRanking'}
              onClick={() => open(null, 'adminDispatchRanking')}
            />
          )}
          {/* Admin only: the terms partners accept (the backend allows only ADMIN to publish). */}
          {canReviewKyc && (
            <SettingRow
              icon={LegalDocument01Icon}
              title={t('Partner terms')}
              hint={t('The rules a partner agrees to work by')}
              isOpen={openKind === 'adminPartnerTerms'}
              onClick={() => open(null, 'adminPartnerTerms')}
            />
          )}
        </section>

        {/* When levels change, and the manual "work them out now". */}
        <div className="mt-[8px] flex items-center gap-[10px] rounded-[14px] bg-secondary/30 px-[14px] py-[10px]">
          <HugeiconsIcon icon={Calculator01Icon} size={20} strokeWidth={1.8} className="shrink-0 text-primary" />
          <p className="min-w-0 flex-1 text-[12px] font-medium leading-[1.45] text-muted">
            {t('Levels are worked out by themselves on the 1st of each month. A locked level does not change.')}
          </p>
          {canManageLevels && (
            <button
              type="button"
              disabled={run.isPending}
              onClick={() => {
                if (window.confirm(t("Every partner's level will be worked out again now against the targets (locked ones excepted). Run it?"))) run.mutate();
              }}
              className="h-[32px] shrink-0 cursor-pointer rounded-[10px] border border-chip bg-white px-[10px] text-[12px] font-semibold text-ink hover:bg-surface disabled:cursor-not-allowed"
            >
              {run.isPending ? t('Working it out...') : t('Work it out now')}
            </button>
          )}
        </div>

        {/* The list: who is where. A row opens that partner's level page; bulk change only on request. */}
        <div className="mt-[12px] flex items-center justify-between gap-[8px] px-[4px]">
          <p className="text-[13px] font-semibold text-ink">
            Partners ({formatNumber(visible.length)})
          </p>
          {canManageLevels && partners.length > 0 && (
            <button
              type="button"
              onClick={() => {
                setIsBulkMode((on) => !on);
                setSelected(new Set());
              }}
              className="h-[32px] cursor-pointer rounded-[10px] px-[10px] text-[12px] font-semibold text-primary hover:bg-surface"
            >
              {isBulkMode ? t('Cancel') : t('Set levels together')}
            </button>
          )}
        </div>
        <p className="px-[4px] pb-[4px] text-[12px] font-medium text-muted">
          {isBulkMode ? t('Tick whose level you are changing. Pick a level below and save.') : t('Tap a name: their level, their progress and the option to change it open on the right.')}
        </p>

        {isBulkMode && visible.length > 0 && (
          <label className="flex cursor-pointer items-center gap-[8px] px-[10px] py-[8px] text-[13px] font-semibold text-ink">
            <input type="checkbox" checked={allVisibleSelected} onChange={toggleAllVisible} className="size-[16px] cursor-pointer accent-primary" />
            Select everyone shown ({formatNumber(visible.length)})
          </label>
        )}

        {isLoading && <LoadingState />}
        {isError && <SidebarError>{t('The partner list could not be loaded.')}</SidebarError>}
        {!isLoading && visible.length === 0 && <SidebarEmpty>{t('Nobody matches this filter.')}</SidebarEmpty>}

        {visible.map((row) => {
          const isOpen = openKind === 'adminPartnerLevel' && openTarget === row.userId;
          return (
            <div key={row.userId} className={`flex items-center gap-[10px] rounded-[12px] p-[10px] transition-colors hover:bg-surface ${isOpen ? 'bg-surface' : ''}`}>
              {isBulkMode && (
                <input
                  type="checkbox"
                  checked={selected.has(row.userId)}
                  onChange={() => toggle(row.userId)}
                  aria-label={`Select ${row.name}`}
                  className="size-[16px] shrink-0 cursor-pointer accent-primary"
                />
              )}
              <button
                type="button"
                onClick={() => {
                  openPanel(row.userId, 'adminPartnerLevel');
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
                      {row.mobileNumber} · {formatNumber(row.totalCompletedOrders)} jobs{row.rating > 0 ? ` · ★ ${formatNumber(row.rating, 1)}` : ''}
                    </span>
                    {/* Working from before KYC, still in the grace period: they get orders but must verify. */}
                    {row.isKycApproved === false && (
                      <span className="shrink-0 rounded-full bg-[#fff4e5] px-[6px] py-[1px] text-[11px] font-semibold text-[#b7791f]">{t('KYC pending')}</span>
                    )}
                  </span>
                </span>
              </button>
            </div>
          );
        })}
      </SidebarScroll>

      {isBulkMode && selected.size > 0 && (
        <div className="shrink-0 border-t border-line bg-white px-[16px] py-[12px]">
          <p className="text-[13px] font-semibold text-ink">{formatNumber(selected.size)} selected: set their level together</p>
          <div className="mt-[8px] flex gap-[8px]">
            <select value={bulkLevel} onChange={(event) => setBulkLevel(event.target.value as PartnerLevel)} className={`${inputClass} cursor-pointer`} aria-label={t('Level')}>
              {LEVELS.map((level) => (
                <option key={level} value={level}>
                  {t(LEVEL_LABEL[level])}
                </option>
              ))}
            </select>
            <label className="flex shrink-0 cursor-pointer items-center gap-[6px] text-[13px] font-medium text-ink">
              <input type="checkbox" checked={bulkLocked} onChange={(event) => setBulkLocked(event.target.checked)} className="size-[16px] cursor-pointer accent-primary" />
              {t('Lock')}
            </label>
          </div>
          {bulkLocked && (
            <input value={bulkReason} maxLength={300} onChange={(event) => setBulkReason(event.target.value)} placeholder={t('Reason (the partner sees it, optional)')} className={`${inputClass} mt-[8px]`} />
          )}
          <p className="mt-[6px] text-[12px] font-medium text-muted">
            {bulkLocked ? t('While it is locked the monthly review does not change this level.') : t('Set without a lock, it is worked out again at the next review (and any earlier lock is released).')}
          </p>
          <div className="mt-[8px] flex gap-[8px]">
            <button type="button" disabled={setMany.isPending} onClick={applyBulk} className={primaryButton}>
              {setMany.isPending ? t('Saving...') : t('Save')}
            </button>
            <button type="button" onClick={() => setSelected(new Set())} className={secondaryButton}>
              {t('Cancel')}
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
