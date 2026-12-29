'use client';

import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { HugeiconsIcon } from '@hugeicons/react';
import { ArrowDown01Icon, ArrowUp01Icon, Delete02Icon } from '@hugeicons/core-free-icons';
import { SidePanelShell } from '@/components/modals/SidePanelShell';
import { formatTaka } from '@/components/modals/place-order/format-taka';
import { AdminGroup, AdminMainService, AdminSubService, catalogAdminService, ReorderLevel } from '@/services/catalog-admin.service';
import { PriceUnit } from '@/types/service.types';
import { inputClass, ServiceContentEditor, smallButton, useAction } from './ServiceContentEditor';

import { LoadingState } from '@/components/ui/BrandLoader';
import { useT } from '@/lib/i18n';
/*
 * The admin's catalog editor: top-bar categories (add, rename, order, hide), which category each main service sits
 * in, the Overview / How to order / Details / FAQ of main services and sub-services, and every sub-service's
 * priced options (variants). Names, pictures and prices of main and sub-services stay in their own editors.
 */
export function AdminCatalogPanel({ onClose }: { onClose: () => void }) {
  const t = useT();
  const { data: groups = [], isLoading } = useQuery({ queryKey: ['admin-catalog-tree'], queryFn: catalogAdminService.tree });
  const { data: ungrouped = [] } = useQuery({ queryKey: ['admin-catalog-ungrouped'], queryFn: catalogAdminService.ungrouped });
  const [newGroup, setNewGroup] = useState('');
  const [newGroupBn, setNewGroupBn] = useState('');
  const create = useAction((body: { name: string; nameBn?: string | null }) => catalogAdminService.createGroup(body), 'Category added');
  const reorder = useAction(({ level, items }: { level: ReorderLevel; items: Array<{ id: string; sortOrder: number }> }) => catalogAdminService.reorder(level, items));

  return (
    <SidePanelShell title={t('Catalog editor')} onClose={onClose}>
      <p className="truncate text-[18px] font-semibold tracking-[-0.36px] text-ink">{t('Category')} </p>

      <form
        className="mt-[16px] flex flex-col gap-[8px]"
        onSubmit={(event) => {
          event.preventDefault();
          if (newGroup.trim())
            create.mutate(
              { name: newGroup.trim(), nameBn: newGroupBn.trim() || null },
              { onSuccess: () => { setNewGroup(''); setNewGroupBn(''); } },
            );
        }}
      >
        <div className="flex gap-[8px]">
          <input value={newGroup} onChange={(event) => setNewGroup(event.target.value)} maxLength={100} placeholder={t('New category (for example: Cleaning Solution)')} className={inputClass} />
          <button type="submit" disabled={!newGroup.trim() || create.isPending} className={`${smallButton} shrink-0 bg-primary text-white`}>
            {t('Add')}
          </button>
        </div>
        <input value={newGroupBn} onChange={(event) => setNewGroupBn(event.target.value)} maxLength={150} placeholder={t('Bengali name (optional)')} className={inputClass} />
      </form>

      {isLoading && <LoadingState />}

      <div className="mt-[16px] flex flex-col gap-[12px]">
        {groups.map((group, index) => (
          <GroupCard
            key={group.id}
            group={group}
            groups={groups}
            onMove={(direction) => {
              const next = [...groups];
              const [moved] = next.splice(index, 1);
              next.splice(index + direction, 0, moved);
              reorder.mutate({ level: 'group', items: next.map((item, sortOrder) => ({ id: item.id, sortOrder })) });
            }}
            canMoveUp={index > 0}
            canMoveDown={index < groups.length - 1}
          />
        ))}
      </div>

      {ungrouped.length > 0 && (
        <section className="mt-[20px] rounded-[12px] border border-amber-200 bg-amber-50 p-[12px]">
          <p className="mb-[8px] text-[14px] font-semibold text-amber-900">{t('In no category (clients do not see these)')}</p>
          {ungrouped.map((main) => (
            <MoveToGroup key={main.id} main={main} groups={groups} />
          ))}
        </section>
      )}
    </SidePanelShell>
  );
}

function GroupCard({ group, groups, onMove, canMoveUp, canMoveDown }: { group: AdminGroup; groups: AdminGroup[]; onMove: (direction: -1 | 1) => void; canMoveUp: boolean; canMoveDown: boolean }) {
  const t = useT();
  const [isOpen, setIsOpen] = useState(false);
  const [name, setName] = useState(group.name);
  const [nameBn, setNameBn] = useState(group.nameBn ?? '');
  const update = useAction((body: Parameters<typeof catalogAdminService.updateGroup>[1]) => catalogAdminService.updateGroup(group.id, body), 'Saved');
  const remove = useAction(() => catalogAdminService.deleteGroup(group.id), 'Category removed');
  const reorder = useAction((items: Array<{ id: string; sortOrder: number }>) => catalogAdminService.reorder('mainService', items));

  const moveMain = (index: number, direction: -1 | 1) => {
    const next = [...group.categories];
    const [moved] = next.splice(index, 1);
    next.splice(index + direction, 0, moved);
    reorder.mutate(next.map((item, sortOrder) => ({ id: item.id, sortOrder })));
  };

  return (
    <section className={`rounded-[12px] border ${group.isActive ? 'border-line' : 'border-dashed border-line opacity-70'}`}>
      <div className="flex items-center gap-[6px] p-[10px]">
        <button type="button" onClick={() => setIsOpen((value) => !value)} className="min-w-0 flex-1 cursor-pointer text-left">
          <p className="truncate text-[15px] font-semibold text-ink">{group.name}</p>
          <p className="text-[12px] text-muted">{group.categories.length} {t('main services')}{group.isActive ? '' : ` · ${t('hidden')}`}</p>
        </button>
        <MoveButtons onMove={onMove} canMoveUp={canMoveUp} canMoveDown={canMoveDown} />
      </div>

      {isOpen && (
        <div className="border-t border-line p-[10px]">
          <div className="flex flex-col gap-[6px]">
            <div className="flex gap-[6px]">
              <input value={name} onChange={(event) => setName(event.target.value)} maxLength={100} className={inputClass} />
              <button
                type="button"
                disabled={!name.trim() || (name.trim() === group.name && nameBn.trim() === (group.nameBn ?? ''))}
                onClick={() => update.mutate({ name: name.trim(), nameBn: nameBn.trim() || null })}
                className={`${smallButton} shrink-0 bg-primary text-white`}
              >
                {t('Save')}
              </button>
            </div>
            <input value={nameBn} onChange={(event) => setNameBn(event.target.value)} maxLength={150} placeholder={t('Bengali name (optional)')} className={inputClass} />
          </div>
          <div className="mt-[8px] flex gap-[6px]">
            <button type="button" onClick={() => update.mutate({ isActive: !group.isActive })} className={`${smallButton} border border-line text-ink`}>
              {group.isActive ? t('Hide') : t('Show')}
            </button>
            <button
              type="button"
              disabled={group.categories.length > 0}
              title={group.categories.length > 0 ? t('Move its main services first') : undefined}
              onClick={() => remove.mutate(undefined)}
              className={`${smallButton} border border-[#d64545] text-[#d64545]`}
            >
              {t('Delete')}
            </button>
          </div>

          <div className="mt-[12px] flex flex-col gap-[8px]">
            {group.categories.map((main, index) => (
              <MainServiceEditor key={main.id} main={main} groups={groups} onMove={(direction) => moveMain(index, direction)} canMoveUp={index > 0} canMoveDown={index < group.categories.length - 1} />
            ))}
            {group.categories.length === 0 && <p className="text-[13px] text-muted">{t('To build a new main service, use + → New Category in the Services list, then choose a category here.')}</p>}
          </div>
        </div>
      )}
    </section>
  );
}

function MainServiceEditor({ main, groups, onMove, canMoveUp, canMoveDown }: { main: AdminMainService; groups: AdminGroup[]; onMove: (direction: -1 | 1) => void; canMoveUp: boolean; canMoveDown: boolean }) {
  const t = useT();
  const [isOpen, setIsOpen] = useState(false);
  return (
    <div className="rounded-[10px] bg-surface">
      <div className="flex items-center gap-[6px] p-[8px]">
        <button type="button" onClick={() => setIsOpen((value) => !value)} className="min-w-0 flex-1 cursor-pointer text-left">
          <p className="truncate text-[14px] font-semibold text-ink">
            {main.iconUrl && !main.iconUrl.startsWith('http') ? `${main.iconUrl} ` : ''}
            {main.name}
          </p>
          <p className="text-[12px] text-muted">{main.services.length} sub services</p>
        </button>
        <MoveButtons onMove={onMove} canMoveUp={canMoveUp} canMoveDown={canMoveDown} />
      </div>
      {isOpen && (
        <div className="flex flex-col gap-[10px] border-t border-line p-[8px]">
          <MoveToGroup main={main} groups={groups} />
          <ServiceContentEditor
            kind="main"
            id={main.id}
            initial={{ included: main.included, excluded: main.excluded, details: main.details ?? '', howToOrder: main.howToOrder }}
            faqs={main.faqs}
          />
          <p className="pt-[4px] text-[13px] font-semibold text-ink">{t('Sub services')}</p>
          {main.services.map((sub) => (
            <SubServiceEditor key={sub.id} sub={sub} isDigital={main.kind === 'DIGITAL'} />
          ))}
        </div>
      )}
    </div>
  );
}

export function MoveToGroup({ main, groups }: { main: Pick<AdminMainService, 'id' | 'name' | 'groupId'>; groups: AdminGroup[] }) {
  const t = useT();
  const move = useAction((groupId: string) => catalogAdminService.updateMainService(main.id, { groupId }), 'Moved');
  return (
    <label className="flex items-center gap-[8px] text-[13px] text-ink">
      <span className="shrink-0">{main.groupId ? t('Category') : main.name}</span>
      <select value={main.groupId ?? ''} onChange={(event) => event.target.value && move.mutate(event.target.value)} className={inputClass}>
        <option value="">{t('Choose a category')}</option>
        {groups.map((group) => (
          <option key={group.id} value={group.id}>
            {group.name}
          </option>
        ))}
      </select>
    </label>
  );
}

function SubServiceEditor({ sub, isDigital }: { sub: AdminSubService; isDigital: boolean }) {
  const [isOpen, setIsOpen] = useState(false);
  const prices = sub.variants.map((variant) => Number(variant.price));
  return (
    <div className="rounded-[8px] border border-line bg-white">
      <button type="button" onClick={() => setIsOpen((value) => !value)} className="flex w-full cursor-pointer items-center justify-between gap-[8px] p-[8px] text-left">
        <span className="truncate text-[13px] font-semibold text-ink">{sub.name}</span>
        <span className="shrink-0 text-[12px] text-muted">
          {sub.variants.length} options{prices.length ? ` · from ${formatTaka(Math.min(...prices))}` : ''}
        </span>
      </button>
      {isOpen && (
        <div className="flex flex-col gap-[10px] border-t border-line p-[8px]">
          <VariantsEditor sub={sub} isDigital={isDigital} />
          <ServiceContentEditor kind="sub" id={sub.id} initial={{ included: sub.included, excluded: sub.excluded, details: sub.details ?? '' }} faqs={sub.faqs} />
        </div>
      )}
    </div>
  );
}

const PRICE_UNITS: Array<{ value: PriceUnit; label: string }> = [
  { value: 'FIXED', label: 'Fixed' },
  { value: 'PER_UNIT', label: 'Per unit' },
  { value: 'PER_SQFT', label: 'Per sqft' },
];

/*
 * The options of one package (Basic / Standard / Premium). A digital package also says how many free revisions
 * each option includes (owner, 2026-12-29); Home & Field counts no revisions, so its rows never ask.
 */
export function VariantsEditor({ sub, isDigital = false }: { sub: AdminSubService; isDigital?: boolean }) {
  const t = useT();
  const [draft, setDraft] = useState({ name: '', nameBn: '', price: '', originalPrice: '', priceUnit: 'FIXED' as PriceUnit, freeRevisions: '' });
  const create = useAction(
    () =>
      catalogAdminService.createVariant({
        serviceId: sub.id,
        name: draft.name.trim(),
        nameBn: draft.nameBn.trim() || null,
        price: Number(draft.price),
        originalPrice: draft.originalPrice ? Number(draft.originalPrice) : undefined,
        priceUnit: draft.priceUnit,
        ...(isDigital && draft.freeRevisions ? { freeRevisions: Number(draft.freeRevisions) } : {}),
      }),
    'Option added',
  );
  const remove = useAction((id: string) => catalogAdminService.deleteVariant(id), 'Option removed');
  const isValid = draft.name.trim() && Number(draft.price) >= 0 && draft.price !== '';

  return (
    <div>
      <p className="mb-[6px] text-[13px] font-semibold text-ink">{t('Options (prices)')}</p>
      <ul className="flex flex-col gap-[4px]">
        {sub.variants.map((variant) => (
          <VariantRow key={variant.id} variant={variant} isDigital={isDigital} onDelete={() => remove.mutate(variant.id)} />
        ))}
      </ul>
      <form
        className="mt-[8px] flex flex-col gap-[6px]"
        onSubmit={(event) => {
          event.preventDefault();
          if (isValid) create.mutate(undefined, { onSuccess: () => setDraft({ name: '', nameBn: '', price: '', originalPrice: '', priceUnit: 'FIXED', freeRevisions: '' }) });
        }}
      >
        <div className="grid grid-cols-2 gap-[6px]">
          <input value={draft.name} onChange={(event) => setDraft({ ...draft, name: event.target.value })} placeholder={t('1 - 2.5 Ton')} maxLength={100} className={inputClass} />
          <input value={draft.nameBn} onChange={(event) => setDraft({ ...draft, nameBn: event.target.value })} placeholder={t('Bengali name (optional)')} maxLength={150} className={inputClass} />
        </div>
        <div className="grid grid-cols-2 gap-[6px] sm:grid-cols-[1fr_1fr_1fr_auto]">
          <input value={draft.price} onChange={(event) => setDraft({ ...draft, price: event.target.value })} placeholder={t('Price')} inputMode="decimal" className={inputClass} />
          <input value={draft.originalPrice} onChange={(event) => setDraft({ ...draft, originalPrice: event.target.value })} placeholder={t('Old price')} inputMode="decimal" className={inputClass} />
          <select value={draft.priceUnit} onChange={(event) => setDraft({ ...draft, priceUnit: event.target.value as PriceUnit })} className={inputClass}>
            {PRICE_UNITS.map((unit) => (
              <option key={unit.value} value={unit.value}>
                {t(unit.label)}
              </option>
            ))}
          </select>
          {isDigital && (
            <input
              value={draft.freeRevisions}
              onChange={(event) => setDraft({ ...draft, freeRevisions: event.target.value.replace(/\D/g, '').slice(0, 2) })}
              placeholder={t('Revisions')}
              aria-label={t('Free revisions')}
              inputMode="numeric"
              className={inputClass}
            />
          )}
          <button type="submit" disabled={!isValid || create.isPending} className={`${smallButton} bg-primary text-white`}>
            {t('Add')}
          </button>
        </div>
      </form>
    </div>
  );
}

function VariantRow({ variant, isDigital, onDelete }: { variant: AdminSubService['variants'][number]; isDigital: boolean; onDelete: () => void }) {
  const t = useT();
  const [nameBn, setNameBn] = useState(variant.nameBn ?? '');
  const [price, setPrice] = useState(String(Number(variant.price)));
  const [originalPrice, setOriginalPrice] = useState(variant.originalPrice != null ? String(Number(variant.originalPrice)) : '');
  const savedRevisions = variant.freeRevisions != null ? String(variant.freeRevisions) : '';
  const [freeRevisions, setFreeRevisions] = useState(savedRevisions);
  const save = useAction(
    () =>
      catalogAdminService.updateVariant(variant.id, {
        nameBn: nameBn.trim() || null,
        price: Number(price),
        originalPrice: originalPrice ? Number(originalPrice) : null,
        ...(isDigital ? { freeRevisions: freeRevisions ? Number(freeRevisions) : null } : {}),
      }),
    'Price saved',
  );
  const isChanged =
    nameBn.trim() !== (variant.nameBn ?? '') ||
    Number(price) !== Number(variant.price) ||
    (isDigital && freeRevisions !== savedRevisions) ||
    (originalPrice || null) !== (variant.originalPrice != null ? String(Number(variant.originalPrice)) : null);

  return (
    <li className="flex flex-col gap-[4px] rounded-[8px] border border-line/60 p-[6px] text-[13px]">
      <div className="flex items-center gap-[6px]">
        <span className="min-w-0 flex-1 truncate text-ink">
          {variant.name} <span className="text-[11px] text-muted">{variant.priceUnit !== 'FIXED' ? `(${variant.priceUnit === 'PER_UNIT' ? t('per unit') : t('per sqft')})` : ''}</span>
        </span>
        <input aria-label={t('Price')} value={price} onChange={(event) => setPrice(event.target.value)} inputMode="decimal" className={`${inputClass} w-[80px]`} />
        <input aria-label={t('Old price')} value={originalPrice} onChange={(event) => setOriginalPrice(event.target.value)} placeholder={t('Old')} inputMode="decimal" className={`${inputClass} w-[80px]`} />
        {/* Digital only: how many free revisions this option is sold with. Empty = the platform default. */}
        {isDigital && (
          <input
            aria-label={t('Free revisions')}
            value={freeRevisions}
            onChange={(event) => setFreeRevisions(event.target.value.replace(/\D/g, '').slice(0, 2))}
            placeholder={t('Rev.')}
            inputMode="numeric"
            className={`${inputClass} w-[60px]`}
          />
        )}
        {isChanged && (
          <button type="button" onClick={() => save.mutate(undefined)} className={`${smallButton} bg-primary text-white`}>
            {t('Save')}
          </button>
        )}
        <button type="button" aria-label={`Delete ${variant.name}`} onClick={onDelete} className="cursor-pointer rounded-full p-[4px] text-[#d64545] hover:bg-[#fdecec]">
          <HugeiconsIcon icon={Delete02Icon} size={15} />
        </button>
      </div>
      <input value={nameBn} onChange={(event) => setNameBn(event.target.value)} maxLength={150} placeholder={t('Bengali name (optional)')} className={inputClass} />
    </li>
  );
}

function MoveButtons({ onMove, canMoveUp, canMoveDown }: { onMove: (direction: -1 | 1) => void; canMoveUp: boolean; canMoveDown: boolean }) {
  const t = useT();
  const button = 'cursor-pointer rounded-full p-[4px] text-ink hover:bg-surface disabled:cursor-not-allowed disabled:opacity-30';
  return (
    <div className="flex shrink-0">
      <button type="button" aria-label={t('Move up')} disabled={!canMoveUp} onClick={() => onMove(-1)} className={button}>
        <HugeiconsIcon icon={ArrowUp01Icon} size={16} />
      </button>
      <button type="button" aria-label={t('Move down')} disabled={!canMoveDown} onClick={() => onMove(1)} className={button}>
        <HugeiconsIcon icon={ArrowDown01Icon} size={16} />
      </button>
    </div>
  );
}
