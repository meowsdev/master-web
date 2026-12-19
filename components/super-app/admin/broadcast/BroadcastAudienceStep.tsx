'use client';

import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { HugeiconsIcon } from '@hugeicons/react';
import { Search01Icon } from '@hugeicons/core-free-icons';
import { fieldControlClass } from '@/components/modals/place-order/OrderField';
import { Skeleton } from '@/components/ui/Skeleton';
import { BroadcastAudience, BroadcastPerson, BroadcastPreview, broadcastService } from '@/services/broadcast.service';
import { ChipRow, filterChipClass } from '../../ChipRow';
import { SupportAvatar } from '../../support/SupportAvatar';
import { PICKS, PRESENCES, PRESENCE_NOTE, ROLES, ROLE_WORD, TOP_PRESETS, VERIFICATIONS, bodyClass, stepLabelClass, useDebounced } from './broadcast-options';
import { useT } from '@/lib/i18n';

/** The first step of a broadcast: narrow down who, then read back how many that is. */
export function BroadcastAudienceStep({
  audience,
  onChange,
  preview,
  count,
}: {
  audience: BroadcastAudience;
  onChange: (next: Partial<BroadcastAudience>) => void;
  preview: { data?: BroadcastPreview; isFetching: boolean };
  count: number;
}) {
  const t = useT();
  const [search, setSearch] = useState('');
  const [showPeople, setShowPeople] = useState(false);
  const debouncedSearch = useDebounced(search);
  const isPicking = audience.pickMode === 'SELECTED';
  const excluded = audience.excludeIds ?? [];
  const included = audience.includeIds ?? [];

  const people = useQuery({
    queryKey: ['broadcast-candidates', audience.audienceRole, audience.verification, audience.presence, debouncedSearch],
    queryFn: () => broadcastService.candidates(audience.audienceRole, audience.verification, audience.presence, debouncedSearch),
    enabled: showPeople || isPicking,
  });

  // Another kind, verification or state: the old picks and exclusions belong to other people.
  const reset = (next: Partial<BroadcastAudience>) => onChange({ ...next, includeIds: [], excludeIds: [] });
  const toggle = (id: string) => {
    if (isPicking) onChange({ includeIds: included.includes(id) ? included.filter((item) => item !== id) : [...included, id] });
    else onChange({ excludeIds: excluded.includes(id) ? excluded.filter((item) => item !== id) : [...excluded, id] });
  };
  const isChecked = (id: string) => (isPicking ? included.includes(id) : !excluded.includes(id));

  return (
    <section>
      <p className={stepLabelClass}>{t('1 · Who gets it')}</p>
      <ChipRow chips={ROLES} activeId={audience.audienceRole} onSelect={(id) => reset({ audienceRole: id })} label={t('Who')} rowClassName="px-0 pb-[6px] pt-[10px]" />
      <ChipRow chips={VERIFICATIONS} activeId={audience.verification} onSelect={(id) => reset({ verification: id })} label={t('Verification')} rowClassName="px-0 py-[3px]" />
      <ChipRow chips={PRESENCES} activeId={audience.presence} onSelect={(id) => reset({ presence: id })} label={t('Right now')} rowClassName="px-0 py-[3px]" />
      <ChipRow chips={PICKS} activeId={audience.pickMode} onSelect={(id) => onChange({ pickMode: id })} label={t('How many')} rowClassName="px-0 pb-[2px] pt-[3px]" />
      {audience.verification !== 'ALL' && <p className={bodyClass}>{t('A partner counts as verified once KYC is approved, anyone else once their number is.')}</p>}
      {PRESENCE_NOTE[audience.presence] && <p className={bodyClass}>{PRESENCE_NOTE[audience.presence]}</p>}

      {audience.pickMode === 'TOP' && (
        <div className="mt-[10px] flex flex-wrap items-center gap-[8px]">
          {TOP_PRESETS.map((value) => (
            <button key={value} type="button" onClick={() => onChange({ topN: value })} className={filterChipClass(audience.topN === value)}>
              Top {value}
            </button>
          ))}
          <label className="flex h-[36px] items-center gap-[6px] rounded-[20px] border border-chip px-[12px] text-[16px] font-semibold text-muted">
            Other
            <input
              type="number"
              min={1}
              max={10000}
              value={audience.topN ?? 5}
              onChange={(event) => onChange({ topN: Math.max(1, Math.min(10000, Number(event.target.value) || 1)) })}
              className="w-[64px] bg-transparent text-ink outline-none"
            />
          </label>
          <p className={`w-full ${bodyClass}`}>{t('Whoever completed the most orders comes first.')}</p>
        </div>
      )}

      {/* One panel for the answer: how many, who they are, and the way to take someone out of it. */}
      <div className="mt-[14px] overflow-hidden rounded-[16px] border border-line bg-white">
        <div className="flex items-center gap-[12px] p-[14px]">
          <div className="min-w-0 flex-1">
            {preview.isFetching ? (
              <Skeleton className="h-[26px] w-[72px] rounded-[8px]" />
            ) : (
              <p className="text-[26px] font-semibold leading-none tracking-[-0.8px] text-ink">{count}</p>
            )}
            <p className={`mt-[7px] ${bodyClass}`}>{count === 1 ? t('person gets it') : t('people get it')}</p>
          </div>
          {preview.data && preview.data.sample.length > 0 && (
            <div className="flex shrink-0 items-center">
              {preview.data.sample.slice(0, 5).map((person, index) => (
                <span key={person.id} className={index === 0 ? '' : '-ml-[10px]'} style={{ zIndex: 5 - index }}>
                  <SupportAvatar name={person.name || person.mobileNumber} photo={person.profilePhoto} sizeClass="size-[30px] ring-1 ring-white" />
                </span>
              ))}
            </div>
          )}
        </div>
        {preview.data && count > 0 && (
          <p className={`border-t border-line px-[14px] py-[10px] ${bodyClass}`}>
            {audience.audienceRole === 'ALL' && `Client ${preview.data.byRole.CLIENT} · Partner ${preview.data.byRole.PARTNER} · Specialist ${preview.data.byRole.SPECIALIST} — `}
            {preview.data.sample.map((person) => person.name || person.mobileNumber).join(', ')}
            {preview.data.count > preview.data.sample.length && ` and ${preview.data.count - preview.data.sample.length} more`}
          </p>
        )}
        <button
          type="button"
          onClick={() => (isPicking ? undefined : setShowPeople((value) => !value))}
          disabled={isPicking}
          className="flex w-full items-center justify-between gap-[8px] border-t border-line px-[14px] py-[11px] text-left enabled:cursor-pointer"
        >
          <span className="text-[13px] font-semibold text-ink">
            {isPicking ? `${included.length} ${t('ticked below')}` : t('Leave someone out')}
            {!isPicking && excluded.length > 0 && <span className="text-[#d64545]"> · {excluded.length} {t('left out')}</span>}
          </span>
          {!isPicking && <span className="shrink-0 text-[13px] font-semibold text-primary">{showPeople ? t('Hide') : t('See the list')}</span>}
        </button>
        {(isPicking || showPeople) && (
          <PeopleList
            people={people.data}
            isLoading={people.isLoading}
            search={search}
            onSearch={setSearch}
            isChecked={isChecked}
            onToggle={toggle}
            hint={isPicking ? t('Tick whoever you send it to.') : t('Untick anyone who should not get it.')}
          />
        )}
      </div>
      <p className={`mt-[8px] ${bodyClass}`}>{t('A banned account never gets it.')}</p>
    </section>
  );
}

function PeopleList({
  people,
  isLoading,
  search,
  onSearch,
  isChecked,
  onToggle,
  hint,
}: {
  people?: BroadcastPerson[];
  isLoading: boolean;
  search: string;
  onSearch: (value: string) => void;
  isChecked: (id: string) => boolean;
  onToggle: (id: string) => void;
  hint: string;
}) {
  const t = useT();
  return (
    <div className="border-t border-line p-[14px]">
      <div className="flex items-center gap-[8px] rounded-[10px] border border-line px-[10px] py-[8px]">
        <HugeiconsIcon icon={Search01Icon} size={16} className="text-muted" />
        <input value={search} onChange={(event) => onSearch(event.target.value)} placeholder={t('Search by name or number')} className={fieldControlClass} />
      </div>
      <p className={`mt-[8px] ${bodyClass}`}>{hint}</p>
      <ul className="mt-[6px] max-h-[280px] overflow-y-auto">
        {isLoading && (
          <li className="flex flex-col gap-[8px] py-[6px]">
            <Skeleton className="h-[40px] w-full rounded-[10px]" />
            <Skeleton className="h-[40px] w-full rounded-[10px]" />
          </li>
        )}
        {people?.length === 0 && <li className={`py-[12px] text-center ${bodyClass}`}>{t('Nobody was found.')}</li>}
        {people?.slice(0, 200).map((person) => {
          const name = person.name || person.mobileNumber;
          return (
            <li key={person.id}>
              <label className="flex cursor-pointer items-center gap-[10px] rounded-[10px] px-[6px] py-[6px] hover:bg-surface">
                <input type="checkbox" checked={isChecked(person.id)} onChange={() => onToggle(person.id)} className="size-[18px] shrink-0 cursor-pointer accent-primary" />
                <SupportAvatar name={name} photo={person.profilePhoto} sizeClass="size-[32px]" />
                <span className="flex min-w-0 flex-1 flex-col">
                  <span className="truncate text-[14px] font-semibold text-ink">{name}</span>
                  <span className="truncate text-[12px] font-normal text-muted">
                    {t(ROLE_WORD[person.role])} · {person.isVerified ? t('verified') : t('not verified')} · {person.completedOrders} {t('orders completed')}
                  </span>
                </span>
              </label>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
