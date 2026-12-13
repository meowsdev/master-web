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
import { Service } from '@/types/service.types';
import { AreaPicker } from './AdminKycFillPanel';
import { Section } from './MemberParts';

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
  const partner = member.partner as PartnerSection;
  return (
<<<<<<< Updated upstream
    <Section title="পার্টনার সেটআপ (Admin)">
=======
    <Section title="Partner setup (admin)">
>>>>>>> Stashed changes
      <SetupSwitch
        adminId={adminId}
        memberId={member.id}
        kind="company-employee"
        isOn={Boolean(partner.isCompanyEmployee)}
<<<<<<< Updated upstream
        title="পার্মানেন্ট পার্টনার"
        hint={
          partner.isCompanyEmployee
            ? 'চালু · কোম্পানির কর্মী: কমিশন 100%, টিপস নিজের, শুধু নিজের উপজেলার অর্ডার পাবে।'
            : 'বন্ধ · সাধারণ পার্টনার। স্পেশালিস্ট থাকলে চালু করা যাবে না।'
=======
        title="Permanent partner"
        hint={
          partner.isCompanyEmployee
            ? 'On · a company employee: 100% commission, tips are theirs, and only orders in their own upazila.'
            : 'Off · an ordinary partner. It cannot be turned on while they have specialists.'
>>>>>>> Stashed changes
        }
      />
      <SetupSwitch
        adminId={adminId}
        memberId={member.id}
        kind="auto-verified"
        isOn={Boolean(partner.isAutoVerified)}
<<<<<<< Updated upstream
        title="অটো-ভেরিফাইড"
        hint={partner.isAutoVerified ? 'চালু · KYC ছাড়াই ভেরিফাইড হিসেবে অর্ডার পাবে।' : 'বন্ধ · KYC ভেরিফাই হলে তবেই অর্ডার পাবে।'}
=======
        title="Auto-verified"
        hint={partner.isAutoVerified ? 'On · counted as verified and gets orders without KYC.' : 'Off · they only get orders once the KYC is verified.'}
>>>>>>> Stashed changes
      />
      <ProfileEditor adminId={adminId} member={member} companyName={partner.companyName} />
      {/* Each key is named, so an empty list (no areas, no skills) does not give both editors the same empty key. */}
      <AreasEditor key={`areas:${partner.areas.map((area) => area.upazilaId).join(',')}`} adminId={adminId} memberId={member.id} saved={partner.areas} />
      <SkillsEditor key={`skills:${(partner.skillIds ?? []).join(',')}`} adminId={adminId} memberId={member.id} savedIds={partner.skillIds ?? []} />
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
  const save = useSetPartnerProfile(adminId, member.id);
  const [name, setName] = useState(member.name ?? '');
  const [company, setCompany] = useState(companyName ?? '');
  const [districtId, setDistrictId] = useState<number | null>(member.districtId ?? null);
  const [upazilaId, setUpazilaId] = useState<number | null>(member.upazilaId ?? null);
  const { districts, upazilas } = useLocationOptions(districtId);
  const canSave = name.trim().length > 0 && (districtId === null) === (upazilaId === null) && !save.isPending;

  return (
    <div>
      <p className={subTitle}>Name, company and address</p>
      <div className="flex flex-col gap-[8px]">
        <input value={name} onChange={(event) => setName(event.target.value)} placeholder="Name" aria-label="Name" className={inputClass} />
        <input value={company} onChange={(event) => setCompany(event.target.value)} placeholder="Company name (optional)" aria-label="Company name" className={inputClass} />
        <OrderSelect
          icon={Location01Icon}
          placeholder="District"
          value={districtId ? String(districtId) : ''}
          options={districts.map((item) => ({ value: String(item.id), label: item.name }))}
          onChange={(value) => {
            setDistrictId(value ? Number(value) : null);
            setUpazilaId(null);
          }}
        />
        <OrderSelect
          icon={Location01Icon}
          placeholder="Upazila"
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
          {save.isPending ? 'Saving...' : 'Save the profile'}
        </button>
      </div>
    </div>
  );
}

type Area = { districtId: number; upazilaId: number; name?: string | null };

function AreasEditor({ adminId, memberId, saved }: { adminId: string; memberId: string; saved: Area[] }) {
  const save = useSetPartnerAreas(adminId, memberId);
  const [areas, setAreas] = useState<Area[]>(saved);

  return (
    <div>
      <p className={subTitle}>Upazilas they work in</p>
      <AreaPicker areas={areas} onChange={setAreas} />
      <button
        type="button"
        disabled={areas.length === 0 || save.isPending}
        onClick={() => save.mutate(areas.map(({ districtId, upazilaId }) => ({ districtId, upazilaId })))}
        className={saveClass}
      >
        {save.isPending ? 'Saving...' : 'Save the areas'}
      </button>
    </div>
  );
}

/* The same choice as the partner's own "Services I offer": a category, then its main services; a main service on = all its sub-services. */
function SkillsEditor({ adminId, memberId, savedIds }: { adminId: string; memberId: string; savedIds: string[] }) {
  const save = useSetPartnerSkills(adminId, memberId);
  const { data: services = [], isLoading: isLoadingServices } = useQuery<Service[]>({ queryKey: ['partner-skill-services'], queryFn: () => servicesService.getServices(), staleTime: 0 });
  const { data: groups = [] } = useQuery({ queryKey: ['catalog-groups'], queryFn: catalogService.getGroups, staleTime: 60_000 });
  const { data: mainServices = [] } = useQuery({ queryKey: ['partner-skill-main-services'], queryFn: () => catalogService.getMainServices(), staleTime: 0 });
  const [selectedIds, setSelectedIds] = useState<Set<string>>(() => new Set(savedIds));
  const [groupId, setGroupId] = useState<string | null>(null);

  const subsByMain = useMemo(() => {
    const byMain = new Map<string, Service[]>();
    services.forEach((service) => byMain.set(service.categoryId, [...(byMain.get(service.categoryId) ?? []), service]));
    return byMain;
  }, [services]);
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
      <p className={subTitle}>Services (skills)</p>
      <select
        value={groupId ?? ''}
        onChange={(event) => setGroupId(event.target.value || null)}
        aria-label="Category"
        className={`cursor-pointer ${inputClass}`}
      >
        <option value="">{isLoadingServices ? 'Loading...' : 'Choose a category'}</option>
        {groups.map((group) => (
          <option key={group.id} value={group.id}>
            {group.name}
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
                  {main.name}
                </button>
              );
            })}
        </div>
      )}
      <p className="mt-[8px] text-[12px] font-medium text-muted">{chosenCount === 0 ? 'No service chosen' : `${chosenCount} services chosen`}</p>
      <button type="button" disabled={save.isPending || isLoadingServices} onClick={() => save.mutate([...selectedIds])} className={saveClass}>
        {save.isPending ? 'Saving...' : 'Save the services'}
      </button>
    </div>
  );
}
