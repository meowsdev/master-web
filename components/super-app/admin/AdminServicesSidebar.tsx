'use client';

import { useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { HugeiconsIcon } from '@hugeicons/react';
import { PlusSignIcon } from '@hugeicons/core-free-icons';
import { mainServiceToEntry } from '@/lib/main-service';
import { catalogService } from '@/services/catalog.service';
import { useAdminCatalogStore } from '@/store/useAdminCatalogStore';
import { useCatalogPanelStore } from '@/store/useCatalogPanelStore';
import { useOrderPanelStore } from '@/store/useOrderPanelStore';
import { User } from '@/types/auth.types';
import { Service } from '@/types/service.types';
import { ClientSidebarTop } from '../ClientSidebarTop';
import { ServiceListItem } from '../ServiceListItem';
import { filterChipClass } from '../ChipRow';
import { AdminMainEntry, useAdminCatalog } from './useAdminCatalog';
import { StaffSidebarHeader } from './AdminProfileHeader';
import { CategoryChipMenu, CategoryMenuTarget } from './CategoryChipMenu';
import { CategoryFormDialog } from './CategoryFormDialog';
import { isNarrowScreen } from '@/lib/is-narrow';
import { useStaffPermissions } from '@/hooks/useStaffPermissions';
import { ServiceKindTabs, kindOf } from '../ServiceKindTabs';
import type { ServiceKind } from '@/types/catalog.types';
import { SidebarEmpty, SidebarLoading, SidebarScroll } from '../SidebarList';
import { useLocalizedName, useT } from '@/lib/i18n';

const NO_CATEGORY = 'No category';

/* A main service clients cannot see yet (hidden, or in no category), shaped like a list row. */
function hiddenEntry(main: AdminMainEntry, t: (text: string) => string): Service {
  const now = new Date(0).toISOString();
  return {
    id: main.id,
    categoryId: main.id,
    kind: main.kind ?? 'HOME',
    name: main.name,
    nameBn: main.nameBn ?? null,
    description: main.group ? t('Hidden') : t(NO_CATEGORY),
    isFixedPrice: false,
    basePrice: 0,
    isActive: false,
    isMainService: true,
    groupId: main.groupId,
    category: { id: main.id, name: main.group?.name ?? NO_CATEGORY, nameBn: main.group?.nameBn ?? null, slug: main.id, iconUrl: main.iconUrl ?? null, isFixedPrice: false, basePrice: 0, isActive: false, createdAt: now, updatedAt: now },
    createdAt: now,
    updatedAt: now,
  };
}

/* The "Add" chip: opens the same box as Edit, for the new category's name and icon, in the open tab. */
function AddCategoryChip({ kind }: { kind: ServiceKind }) {
  const t = useT();
  const [isOpen, setIsOpen] = useState(false);
  // The same chip as the filters beside it.
  const chipClass = filterChipClass(false);

  return (
    <>
      <button type="button" onClick={() => setIsOpen(true)} className={`${chipClass} cursor-pointer hover:bg-surface`}>
        {t('Add')}
      </button>
      {isOpen && <CategoryFormDialog kind={kind} onClose={() => setIsOpen(false)} />}
    </>
  );
}

/*
 * The Services view of a staff member with service rights: the client's list, row for row (category chips, one
 * row per main service), plus what only staff may do: Add a category (right-click one to edit or delete it), + / Add
 * New Services for a main service, and
 * the main services clients cannot see yet at the end.
 */
export function AdminServicesSidebar({ user, onServiceOpened, onOpenAuth }: { user: User; onServiceOpened: () => void; onOpenAuth: () => void }) {
  const t = useT();
  const l = useLocalizedName();
  const { data: publicEntries = [], isLoading } = useQuery<Service[]>({
    queryKey: ['super-app-services'],
    queryFn: async () => (await catalogService.getMainServices()).map(mainServiceToEntry),
  });
  // Counselors (owner, 2026-12-07) see the published services and book them for clients; only service managers add
  // or edit, and see the hidden ones.
  const { canManageServices: canEdit } = useStaffPermissions();
  const { groups, mains } = useAdminCatalog({ enabled: canEdit });
  const selectedId = useAdminCatalogStore((state) => state.mainServiceId);
  const selectMainService = useAdminCatalogStore((state) => state.selectMainService);
  const openPanel = useOrderPanelStore((state) => state.open);
  const closePanel = useOrderPanelStore((state) => state.close);
  const openMainService = useCatalogPanelStore((state) => state.openMainService);
  const [searchQuery, setSearchQuery] = useState('');
  const [activeCategory, setActiveCategory] = useState('All');
  // The two kinds of service (docs/digital-service.md), the same tabs the client sees.
  const [serviceKind, setServiceKind] = useState<ServiceKind>('HOME');
  // Right-click on a category chip: Edit / Delete (not on "All" or "no category", which are not real categories).
  const [chipMenu, setChipMenu] = useState<CategoryMenuTarget | null>(null);

  const entries = useMemo(() => {
    const shown = new Set(publicEntries.map((entry) => entry.id));
    return [...publicEntries, ...mains.filter((main) => !shown.has(main.id)).map((main) => hiddenEntry(main, t))];
  }, [publicEntries, mains, t]);
  const hasUngrouped = mains.some((main) => !main.group);
  /*
   * Home & Field keeps every chip it always had. Digital shows only the chips that hold a digital main service, so
   * the new tab never offers an empty category.
   */
  const categoryNames = canEdit
    ? [
        ...groups.filter((group) => kindOf(group) === serviceKind).map((group) => group.name),
        // A main service in no category belongs to no tab's chips but Home & Field, where it always showed.
        ...(hasUngrouped && serviceKind === 'HOME' ? [NO_CATEGORY] : []),
      ]
    : [
        ...new Set(
          publicEntries
            .filter((entry) => kindOf(entry) === serviceKind)
            .map((entry) => entry.category?.name)
            .filter((name): name is string => Boolean(name)),
        ),
      ];

  const chipLabels = useMemo(() => {
    const labels: Record<string, string> = {};
    if (canEdit) {
      for (const group of groups) {
        if (kindOf(group) === serviceKind) labels[group.name] = l(group.name, group.nameBn);
      }
    } else {
      for (const entry of publicEntries) {
        if (kindOf(entry) === serviceKind && entry.category?.name) {
          labels[entry.category.name] = l(entry.category.name, entry.category.nameBn);
        }
      }
    }
    return labels;
  }, [canEdit, groups, publicEntries, serviceKind, l]);

  // The same category pictures the client's chips wear, so staff and client read one list.
  const chipIcons = useMemo(() => {
    const icons: Record<string, string | null> = {};
    if (canEdit) {
      for (const group of groups) {
        if (kindOf(group) === serviceKind) icons[group.name] = group.iconUrl ?? null;
      }
    } else {
      for (const entry of publicEntries) {
        if (kindOf(entry) === serviceKind && entry.category?.name) {
          icons[entry.category.name] = entry.category.iconUrl ?? null;
        }
      }
    }
    return icons;
  }, [canEdit, groups, publicEntries, serviceKind]);

  const visibleEntries = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    return entries
      .filter((entry) => kindOf(entry) === serviceKind)
      .filter((entry) => activeCategory === 'All' || entry.category?.name === activeCategory)
      .filter((entry) => !query || `${entry.name} ${entry.nameBn ?? ''} ${entry.category?.name ?? ''} ${entry.category?.nameBn ?? ''}`.toLowerCase().includes(query));
  }, [entries, searchQuery, activeCategory, serviceKind]);

  const select = (entry: Service) => {
    selectMainService(entry.id);
    closePanel();
    // Same as the client: its Overview, FAQ, How to Order, Review and Details open on the right, here with edit.
    // Phones and tablets in portrait: they would cover the packages, so they open from the chat's title instead.
    if (!isNarrowScreen()) openMainService(entry.id);
    onServiceOpened();
  };
  const newMainService = () => {
    openPanel(null, 'adminCategory');
    onServiceOpened();
  };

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
        activeFilterChip={activeCategory}
        onSelectFilterChip={setActiveCategory}
        categoryNames={categoryNames}
        chipLabels={chipLabels}
        chipIcons={chipIcons}
        afterSearch={<ServiceKindTabs activeKind={serviceKind} onSelect={setServiceKind} />}
        chipsTrailing={canEdit ? <AddCategoryChip kind={serviceKind} /> : undefined}
        onFilterChipContextMenu={
          canEdit
            ? (chip, event) => {
                const group = groups.find((item) => item.name === chip);
                if (group) setChipMenu({ group, x: event.clientX, y: event.clientY });
              }
            : undefined
        }
        isSearchCollapsed={false}
        searchPlaceholder={t('Search services')}
        profileSlot={<StaffSidebarHeader user={user} action={canEdit ? { label: t('New main service'), onClick: newMainService } : undefined} />}
      />

      <SidebarScroll bottom="24px">
        {isLoading && <SidebarLoading>{t('Loading services...')}</SidebarLoading>}
        {!isLoading && visibleEntries.length === 0 && <SidebarEmpty>{t('No services match.')}</SidebarEmpty>}
        {visibleEntries.map((entry) => (
          <div key={entry.id} className={entry.isActive ? '' : 'opacity-60'}>
            <ServiceListItem service={entry} isSelected={entry.id === selectedId} onSelect={select} isDarkMode={false} />
          </div>
        ))}
        {canEdit && (
        <button
          type="button"
          onClick={newMainService}
          className="mx-auto mt-[16px] flex h-[40px] cursor-pointer items-center gap-[6px] rounded-[10px] border border-chip bg-white px-[20px] text-[14px] font-semibold text-ink"
        >
          <HugeiconsIcon icon={PlusSignIcon} size={18} strokeWidth={2.5} />
          {t('Add New Services')}
        </button>
        )}
      </SidebarScroll>

      {chipMenu && (
        <CategoryChipMenu
          target={chipMenu}
          onClose={() => setChipMenu(null)}
          // A deleted category cannot stay the filter.
          onDeleted={(group) => activeCategory === group.name && setActiveCategory('All')}
          // A renamed category stays the filter under its new name.
          onRenamed={(oldName, newName) => activeCategory === oldName && setActiveCategory(newName)}
        />
      )}
    </>
  );
}
