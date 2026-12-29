'use client';

import { useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Location01Icon } from '@hugeicons/core-free-icons';
import { OrderSelect } from '@/components/modals/place-order/OrderField';
import { useLocationOptions } from '@/hooks/useLocationOptions';
import { useSetAutoVerified, useSetCompanyEmployee, useSetPartnerAreas, useSetPartnerProfile, useSetPartnerSkills } from '@/hooks/useAdminMember';
import { catalogService } from '@/services/catalog.service';
import { servicesService } from '@/services/services.service';
import { MemberDetails, PartnerSection } from '@/types/admin-member.types';
import { ServiceKind } from '@/types/catalog.types';
import { kindOf } from '../../ServiceKindTabs';
import { Service } from '@/types/service.types';
import { AdminAreaPicker } from '../../kyc/AdminAreaPicker';
import { Section } from './MemberParts';
import { useLocalizedName, useT } from '@/lib/i18n';

const inputClass = 'h-[44px] w-full rounded-[10px] border border-line bg-white px-[12px] text-[14px] font-medium text-ink outline-none focus:border-primary';
const saveClass =
  'mx-auto mt-[12px] block h-[40px] w-fit min-w-[220px] cursor-pointer rounded-[10px] border border-chip bg-white px-[24px] text-[14px] font-semibold text-ink disabled:cursor-not-allowed disabled:text-faint';
const subTitle = 'mt-[20px] mb-[6px] text-[13px] font-semibold text-ink';

/*
 * Admin only (owner, 2026-12-09): a partner's setup, filled in by the admin for the partner.
 * - Permanent (company employee): 100% commission; orders only in their own upazilas; no specialists.
 * - Auto-verified: gets orders as if KYC were verified.
 * - Name, company name, address area, work upazilas and services, each saved on its own button.
 * Rules: docs/permanent-partners.md.
 */
export function PartnerSetupControl({ adminId, member }: { adminId: string; member: MemberDetails }) {
  const t = useT();
  const partner = member.partner as PartnerSection;
  const isDigital = partner.kind === 'DIGITAL';
  return (
    <Section title={t('Partner setup (admin)')}>
      <SetupSwitch
        adminId={adminId}
        memberId={member.id}
        kind="company-employee"
        isOn={Boolean(partner.isCompanyEmployee)}
        title={t('Permanent partner')}
        hint={
          partner.isCompanyEmployee
            ? t('On · a company employee: 100% commission, tips are theirs, and only orders in their own upazila.')
            : t('Off · an ordinary partner. It cannot be turned on while they have specialists.')
        }
      />
      <SetupSwitch
        adminId={adminId}
        memberId={member.id}
        kind="auto-verified"
        isOn={Boolean(partner.isAutoVerified)}
        title={t('Auto-verified')}
        hint={partner.isAutoVerified ? t('On · counted as verified and gets orders without KYC.') : t('Off · they only get orders once the KYC is verified.')}
      />
      <ProfileEditor adminId={adminId} member={member} companyName={partner.companyName} />
      {/*
        * Work areas are a Home & Field thing: a digital partner delivers online and takes orders from anywhere
        * (docs/digital-service.md; owner, 2026-12-29), so they are not asked where they travel.
        * Each key is named, so an empty list (no areas, no skills) does not give both editors the same empty key.
        */}
      {isDigital ? (
        <p className="mt-[20px] text-[12px] font-medium leading-relaxed text-muted">{t('A digital partner works online, so no area is needed: orders reach them from anywhere.')}</p>
      ) : (
        <AreasEditor key={`areas:${partner.areas.map((area) => area.upazilaId).join(',')}`} adminId={adminId} memberId={member.id} saved={partner.areas} />
      )}
      <SkillsEditor key={`skills:${(partner.skillIds ?? []).join(',')}`} adminId={adminId} memberId={member.id} savedIds={partner.skillIds ?? []} kind={partner.kind} />
    </Section>
  );
}

function SetupSwitch({ adminId, memberId, kind, isOn, title, hint }: { adminId: string; memberId: string; kind: 'company-employee' | 'auto-verified'; isOn: boolean; title: string; hint: string }) {
  const companyEmployee = useSetCompanyEmployee(adminId, memberId);
  const autoVerified = useSetAutoVerified(adminId, memberId);
  const save = kind === 'company-employee' ? companyEmployee : autoVerified;

  return (
    <div className="mb-[12px] flex items-center justify-between gap-[12px]">
      <span className="flex flex-col">
        <span className="text-[14px] font-semibold text-ink">{title}</span>
        <span className="text-[12px] font-medium leading-relaxed text-muted">{hint}</span>
      </span>
      <button
        type="button"
        role="switch"
        aria-checked={isOn}
        aria-label={title}
        disabled={save.isPending}
        onClick={() => save.mutate(!isOn)}
        className="relative h-[22px] w-[40px] shrink-0 cursor-pointer rounded-full transition-colors disabled:cursor-not-allowed disabled:opacity-50"
      >
        <span className={`absolute inset-0 rounded-full ${isOn ? 'bg-primary' : 'bg-muted/40'}`} />
        <span className={`absolute top-[3px] size-[16px] rounded-full bg-white shadow transition-all ${isOn ? 'left-[21px]' : 'left-[3px]'}`} />
      </button>
    </div>
  );
}

function ProfileEditor({ adminId, member, companyName }: { adminId: string; member: MemberDetails; companyName: string | null }) {
  const t = useT();
  const save = useSetPartnerProfile(adminId, member.id);
  const [name, setName] = useState(member.name ?? '');
  const [company, setCompany] = useState(companyName ?? '');
  const [districtId, setDistrictId] = useState<number | null>(member.districtId ?? null);
  const [upazilaId, setUpazilaId] = useState<number | null>(member.upazilaId ?? null);
  const { districts, upazilas } = useLocationOptions(districtId);
  const canSave = name.trim().length > 0 && (districtId === null) === (upazilaId === null) && !save.isPending;

  return (
    <div>
      <p className={subTitle}>{t('Name, company and address')}</p>
      <div className="flex flex-col gap-[8px]">
        <input value={name} onChange={(event) => setName(event.target.value)} placeholder={t('Name')} aria-label={t('Name')} className={inputClass} />
        <input value={company} onChange={(event) => setCompany(event.target.value)} placeholder={t('Company name (optional)')} aria-label={t('Company name')} className={inputClass} />
        <OrderSelect
          icon={Location01Icon}
          placeholder={t('District')}
          value={districtId ? String(districtId) : ''}
          options={districts.map((item) => ({ value: String(item.id), label: item.name }))}
          onChange={(value) => {
            setDistrictId(value ? Number(value) : null);
            setUpazilaId(null);
          }}
        />
        <OrderSelect
          icon={Location01Icon}
          placeholder={t('Upazila')}
          value={upazilaId ? String(upazilaId) : ''}
          disabled={!districtId}
          options={upazilas.map((item) => ({ value: String(item.id), label: item.name }))}
          onChange={(value) => setUpazilaId(value ? Number(value) : null)}
        />
        <button
          type="button"
          disabled={!canSave}
          onClick={() =>
            save.mutate({
              name: name.trim(),
              companyName: company.trim() || null,
              ...(districtId && upazilaId ? { districtId, upazilaId } : {}),
            })
          }
          className={saveClass}
        >
          {save.isPending ? t('Saving...') : t('Save the profile')}
        </button>
      </div>
    </div>
  );
}

type Area = { districtId: number; upazilaId: number; name?: string | null };

function AreasEditor({ adminId, memberId, saved }: { adminId: string; memberId: string; saved: Area[] }) {
  const t = useT();
  const save = useSetPartnerAreas(adminId, memberId);
  const [areas, setAreas] = useState<Area[]>(saved);

  return (
    <div>
      <p className={subTitle}>{t('Upazilas they work in')}</p>
      <AdminAreaPicker areas={areas} onChange={setAreas} />
      <button
        type="button"
        disabled={areas.length === 0 || save.isPending}
        onClick={() => save.mutate(areas.map(({ districtId, upazilaId }) => ({ districtId, upazilaId })))}
        className={saveClass}
      >
        {save.isPending ? t('Saving...') : t('Save the areas')}
      </button>
    </div>
  );
}

/*
 * The same choice as the partner's own "Services I offer": a category, then its main services; a main service on =
 * all its sub-services.
 *
 * Only the categories of this partner's kind are offered (owner, 2026-12-29): a digital partner's picker had every
 * Home & Field category in it, and theirs nowhere in sight. It opens on the category of what they already do, so
 * saved services are in front of the admin instead of behind an empty dropdown.
 */
function SkillsEditor({ adminId, memberId, savedIds, kind }: { adminId: string; memberId: string; savedIds: string[]; kind?: ServiceKind }) {
  const t = useT();
  const l = useLocalizedName();
  const save = useSetPartnerSkills(adminId, memberId);
  const { data: services = [], isLoading: isLoadingServices } = useQuery<Service[]>({ queryKey: ['partner-skill-services'], queryFn: () => servicesService.getServices(), staleTime: 0 });
  const { data: groups = [] } = useQuery({ queryKey: ['catalog-groups'], queryFn: catalogService.getGroups, staleTime: 60_000 });
  const { data: mainServices = [] } = useQuery({ queryKey: ['partner-skill-main-services'], queryFn: () => catalogService.getMainServices(), staleTime: 0 });
  const [selectedIds, setSelectedIds] = useState<Set<string>>(() => new Set(savedIds));
  const [groupId, setGroupId] = useState<string | null>(null);
  const [hasOpenedTheirCategory, setHasOpenedTheirCategory] = useState(false);

  const subsByMain = useMemo(() => {
    const byMain = new Map<string, Service[]>();
    services.forEach((service) => byMain.set(service.categoryId, [...(byMain.get(service.categoryId) ?? []), service]));
    return byMain;
  }, [services]);
  // Only this partner's kind; without one (an older backend) the whole catalog, as before.
  const shownGroups = kind ? groups.filter((group) => kindOf(group) === kind) : groups;
  // Open on the category of the first service they already do (state derived during render, no effect), so what is
  // saved is visible at once. After that the admin's own choice of category wins.
  if (!hasOpenedTheirCategory && services.length > 0 && mainServices.length > 0) {
    setHasOpenedTheirCategory(true);
    const first = services.find((service) => savedIds.includes(service.id));
    const theirGroup = first ? mainServices.find((main) => main.id === first.categoryId)?.groupId : null;
    if (theirGroup) setGroupId(theirGroup);
  }
  const isMainOn = (mainId: string) => {
    const subs = subsByMain.get(mainId) ?? [];
    return subs.length > 0 && subs.every((service) => selectedIds.has(service.id));
  };
  const toggleMain = (mainId: string) => {
    const turnOff = isMainOn(mainId);
    setSelectedIds((previous) => {
      const next = new Set(previous);
      (subsByMain.get(mainId) ?? []).forEach((service) => (turnOff ? next.delete(service.id) : next.add(service.id)));
      return next;
    });
  };
  const chosenCount = mainServices.filter((main) => isMainOn(main.id)).length;

  return (
    <div>
      <p className={subTitle}>{t('Services (skills)')}</p>
      <select
        value={groupId ?? ''}
        onChange={(event) => setGroupId(event.target.value || null)}
        aria-label={t('Category')}
        className={`cursor-pointer ${inputClass}`}
      >
        <option value="">{isLoadingServices ? t('Loading...') : t('Choose a category')}</option>
        {shownGroups.map((group) => (
          <option key={group.id} value={group.id}>
            {l(group.name, group.nameBn)}
          </option>
        ))}
      </select>
      {groupId && (
        <div className="mt-[10px] flex flex-wrap gap-[8px]">
          {mainServices
            .filter((main) => main.groupId === groupId)
            .map((main) => {
              const hasSubs = (subsByMain.get(main.id) ?? []).length > 0;
              const isOn = isMainOn(main.id);
              return (
                <button
                  key={main.id}
                  type="button"
                  aria-pressed={isOn}
                  disabled={!hasSubs}
                  onClick={() => toggleMain(main.id)}
                  className={`h-[34px] cursor-pointer rounded-full border px-[12px] text-[13px] font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-50 ${isOn ? 'border-secondary bg-secondary text-ink' : 'border-line bg-white text-muted hover:bg-surface'}`}
                >
                  {l(main.name, main.nameBn)}
                </button>
              );
            })}
        </div>
      )}
      <p className="mt-[8px] text-[12px] font-medium text-muted">{chosenCount === 0 ? t('No service chosen') : `${chosenCount} ${t('services chosen')}`}</p>
      <button type="button" disabled={save.isPending || isLoadingServices} onClick={() => save.mutate([...selectedIds])} className={saveClass}>
        {save.isPending ? t('Saving...') : t('Save the services')}
      </button>
    </div>
  );
}
