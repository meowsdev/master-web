'use client';

import { HugeiconsIcon } from '@hugeicons/react';
import { Cancel01Icon, PlusSignIcon, Search01Icon, ShoppingBag02Icon, UserIcon } from '@hugeicons/core-free-icons';
import { GuestBrandButton } from './GuestBrandButton';
import { BrandLogo } from './BrandLogo';
import { MouseEvent, ReactNode, useEffect, useRef, useState } from 'react';
import { FilterChip } from '@/types/super-app.types';
import { User } from '@/types/auth.types';
import { HEADER_BAR_HEIGHT_CLASS } from '@/components/modals/side-panel';
import { ClientProfileHeader } from './ClientProfileHeader';
import { ChipRow } from './ChipRow';
import { categoryChipIcon } from './CategoryChipIcon';
import { railIconClass } from './RailIconButton';
import { useT } from '@/lib/i18n';


interface ClientSidebarTopProps {
  isAuthenticated: boolean;
  /** Signed-in client shown in the header instead of the brand row. */
  user?: User | null;
  onStartNewOrder?: () => void;
  onOpenAuth: () => void;
  /** Phones have no navigation rail, so signed-in clients reach these from the header. */
  onOpenOrders?: () => void;
  onOpenAccount?: () => void;
  searchQuery: string;
  onSearchChange: (value: string) => void;
  onSearchFocus: () => void;
  onSearchBlur: () => void;
  activeFilterChip: FilterChip;
  onSelectFilterChip: (chip: FilterChip) => void;
  /** Service categories from the backend, shown as chips after "All" like the Figma design. */
  categoryNames: string[];
  /** Optional display label per chip key (keeps the filter key stable when switching language). */
  chipLabels?: Record<string, string>;
  /** Optional mark per chip key: the category picture an admin uploaded. A chip left out shows its name alone. */
  chipIcons?: Record<string, string | null>;
  /** Order lists: how many each chip holds, shown as "Active (3)". Chips left out show no number. */
  chipCounts?: Record<string, number>;
  /** False when the options-menu header (staff roles) already renders the brand row. */
  showBrandRow?: boolean;
  isSearchCollapsed: boolean;
  /** The Orders list reuses this top section with its own placeholder. */
  searchPlaceholder?: string;
  /** Replaces the client profile header (the partner view shows its own, with the due and Pay Now). */
  profileSlot?: ReactNode;
  /** After the chips, e.g. the staff "Add" chip that creates a category. */
  chipsTrailing?: ReactNode;
  /** Staff: right-click on a category chip (edit / delete). */
  onFilterChipContextMenu?: (chip: FilterChip, event: MouseEvent) => void;
  /** Under the header, above the search: e.g. the partners tab's "Chat | Level" switch. */
  topSlot?: ReactNode;
  /** Between the search and the chips: the services list's "Home & Field | Digital" tabs (docs/digital-service.md). */
  afterSearch?: ReactNode;
  /** A list that is already one filter (e.g. waiting partners) shows no chips. */
  hideChips?: boolean;
  /** Logged out: the full logo's click (home + Company Info). */
  onBrandClick?: () => void;
  /**
   * Given: the search shows as an icon with this beside it (the Support page's place filter); a click on the icon opens
   * the usual search bar over it, animated. Left out: the search bar as always.
   */
  searchToolbar?: ReactNode;
}

/* Brand header, search pill and filter chips of the Figma client sidebar. */
export function ClientSidebarTop({
  isAuthenticated,
  user,
  onStartNewOrder,
  onOpenAuth,
  onOpenOrders,
  onOpenAccount,
  searchQuery,
  onSearchChange,
  onSearchFocus,
  onSearchBlur,
  activeFilterChip,
  onSelectFilterChip,
  categoryNames,
  chipLabels,
  chipIcons,
  chipCounts,
  showBrandRow = true,
  isSearchCollapsed,
  searchPlaceholder = 'Search services',
  profileSlot,
  onBrandClick,
  chipsTrailing,
  onFilterChipContextMenu,
  topSlot,
  afterSearch,
  hideChips = false,
  searchToolbar,
}: ClientSidebarTopProps) {
  const filterChips: FilterChip[] = ['All', ...categoryNames];
  const t = useT();
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const searchInputRef = useRef<HTMLInputElement>(null);
  // With a toolbar the search is an icon until opened (and stays open while it has words in it).
  const isSearchIcon = Boolean(searchToolbar) && !isSearchOpen && searchQuery === '';
  useEffect(() => {
    if (isSearchOpen) searchInputRef.current?.focus();
  }, [isSearchOpen]);
  const closeSearch = () => {
    onSearchChange('');
    setIsSearchOpen(false);
  };

  return (
    <div className="flex shrink-0 flex-col px-[16px] pb-0">
      {/* Same height and divider line as the chat header and the right-hand panel header, so the three line up. */}
      {showBrandRow && (
        <div className={`-mx-[16px] flex ${HEADER_BAR_HEIGHT_CLASS} shrink-0 flex-col justify-center border-b border-line px-[16px]`}>
      {profileSlot}
      {showBrandRow && !profileSlot && isAuthenticated && user && onStartNewOrder && (
        <ClientProfileHeader user={user} onStartNewOrder={onStartNewOrder} />
      )}
      {showBrandRow && !profileSlot && !(isAuthenticated && user && onStartNewOrder) && (
        <div className="flex items-center justify-between">
          {/* Logged out: the full logo, which goes home and closes the right-hand drawer (the rail's icon opens it). */}
          {!isAuthenticated ? (
            <GuestBrandButton onClick={onBrandClick} />
          ) : (
            <div className="flex items-center gap-[8px]">
              <BrandLogo alt="" />
              <span className="text-[18px] font-semibold tracking-[-0.36px] text-ink">{t('SupeerApp')}</span>
            </div>
          )}
          {!isAuthenticated && (
            <div className="flex items-center gap-[8px]">
              {/* On a computer Join Now is in the guest screen's header; a phone shows only this list, so it stays here. */}
              <button
                type="button"
                onClick={onOpenAuth}
                className="btn-warm relative flex h-[40px] shrink-0 overflow-hidden cursor-pointer items-center justify-center whitespace-nowrap rounded-[10px] px-[20px] text-[14px] font-semibold text-white transition-transform hover:scale-105 md:hidden" style={{ filter: 'none' }}
              >
                {/* A soft light sweeps left to right across it, like the Tap to Schedule bar. */}
                <span aria-hidden className="schedule-cta-shine pointer-events-none absolute inset-y-0 left-0 w-[30%] bg-gradient-to-r from-transparent via-white/35 to-transparent" />
                <span className="relative">{t('Join Now')}</span>
              </button>
              {/* A visitor can order too: the form ends with their number and OTP, which signs them in. */}
              {onStartNewOrder && (
                <button
                  type="button"
                  onClick={onStartNewOrder}
                  title={t('Start a new order')}
                  aria-label={t('Start a new order')}
                  className="btn-raised btn-warm flex size-[40px] cursor-pointer items-center justify-center rounded-full text-white transition-transform hover:scale-105"
                >
                  <HugeiconsIcon icon={PlusSignIcon} size={20} strokeWidth={2.5} />
                </button>
              )}
            </div>
          )}
          {isAuthenticated && (
            <div className="flex items-center gap-[8px] md:hidden">
              <button type="button" onClick={onOpenOrders} title={t('My Orders & History')} className="size-[36px] cursor-pointer">
                <span className={railIconClass(false)}><HugeiconsIcon icon={ShoppingBag02Icon} size={22} strokeWidth={1.7} /></span>
              </button>
              <button type="button" onClick={onOpenAccount} title={t('Edit profile')} className="size-[36px] cursor-pointer">
                <span className={railIconClass(false)}><HugeiconsIcon icon={UserIcon} size={22} strokeWidth={1.7} /></span>
              </button>
            </div>
          )}
        </div>
      )}
        </div>
      )}

      {topSlot}

      {/* Animating grid rows from 1fr to 0fr collapses to the content's natural height without measuring it */}
      <div
        className={`grid transition-[grid-template-rows,opacity] duration-300 ease-in-out ${
          isSearchCollapsed ? 'grid-rows-[0fr] opacity-0' : 'grid-rows-[1fr] opacity-100'
        }`}
        aria-hidden={isSearchCollapsed}
      >
        <div className="min-h-0 overflow-hidden">
        {/* Spacing lives inside the clipped box so it collapses together with the content */}
        <div className="flex flex-col gap-[10px] pt-[10px]">
      {searchToolbar ? (
        /* The search icon and the toolbar share one row; opening the search grows it over the toolbar. */
        <div className="flex h-[40px] items-center">
          <div
            className={`flex h-[40px] shrink-0 items-center overflow-hidden rounded-[20px] bg-surface transition-[width,padding] duration-300 ease-in-out ${
              isSearchIcon ? 'w-[40px] px-0' : 'w-full pl-[16px] pr-[8px]'
            }`}
          >
            <button
              type="button"
              onClick={() => (isSearchIcon ? setIsSearchOpen(true) : searchInputRef.current?.focus())}
              title={t('Search')}
              aria-label={t('Search')}
              aria-expanded={!isSearchIcon}
              className={`flex shrink-0 cursor-pointer items-center justify-center text-muted ${isSearchIcon ? 'size-[40px]' : 'size-[24px]'}`}
            >
              <HugeiconsIcon icon={Search01Icon} size={20} strokeWidth={1.8} />
            </button>
            <input
              ref={searchInputRef}
              type="text"
              value={searchQuery}
              onChange={(event) => onSearchChange(event.target.value)}
              onFocus={onSearchFocus}
              onBlur={() => {
                onSearchBlur();
                if (searchQuery === '') setIsSearchOpen(false);
              }}
              onKeyDown={(event) => {
                if (event.key === 'Escape') closeSearch();
              }}
              id="service-search-input"
              placeholder={t(searchPlaceholder)}
              tabIndex={isSearchIcon ? -1 : undefined}
              className={`min-w-0 flex-1 bg-transparent text-[14px] font-medium text-ink outline-none placeholder:text-muted ${isSearchIcon ? 'w-0' : 'ml-[10px]'}`}
            />
            {!isSearchIcon && (
              <button
                type="button"
                // Keeps the input's blur from closing the bar before this click lands.
                onMouseDown={(event) => event.preventDefault()}
                onClick={closeSearch}
                title={t('Close search')}
                aria-label={t('Close search')}
                className="flex size-[28px] shrink-0 cursor-pointer items-center justify-center rounded-full text-muted hover:bg-white"
              >
                <HugeiconsIcon icon={Cancel01Icon} size={16} strokeWidth={2} />
              </button>
            )}
          </div>
          <div
            aria-hidden={!isSearchIcon}
            className={`flex min-w-0 flex-1 transition-[opacity,margin] duration-300 ease-in-out ${isSearchIcon ? 'ml-[8px] opacity-100' : 'invisible ml-0 opacity-0'}`}
          >
            {searchToolbar}
          </div>
        </div>
      ) : (
      <label className="flex h-[40px] items-center gap-[12px] rounded-[20px] bg-surface pl-[24px] pr-[16px]">
        <HugeiconsIcon icon={Search01Icon} size={22} strokeWidth={1.8} className="shrink-0 text-muted" />
        <input
          type="text"
          value={searchQuery}
          onChange={(event) => onSearchChange(event.target.value)}
          onFocus={onSearchFocus}
          onBlur={onSearchBlur}
          id="service-search-input"
          placeholder={t(searchPlaceholder)}
          className="w-full bg-transparent text-[14px] font-medium text-ink outline-none placeholder:text-muted"
        />
      </label>
      )}

      {afterSearch}

      {/* Many categories overflow the row: wheel, drag and the arrows all scroll it sideways. */}
      {hideChips ? <div className="h-[2px]" /> : <ChipRow
        label={t('categories')}
        chips={filterChips.map((chip) => {
          const text = chipLabels?.[chip] ?? chip;
          return {
            id: chip,
            label: chipCounts?.[chip] !== undefined ? `${t(text)} (${chipCounts[chip]})` : text,
            icon: categoryChipIcon(chipIcons?.[chip]),
          };
        })}
        activeId={activeFilterChip}
        onSelect={onSelectFilterChip}
        trailing={chipsTrailing}
        rowClassName="py-[12px]"
        onChipContextMenu={onFilterChipContextMenu}
      />}
        </div>
        </div>
      </div>
    </div>
  );
}
