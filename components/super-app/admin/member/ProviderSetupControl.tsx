'use client';

import { useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Location01Icon } from '@hugeicons/core-free-icons';
import { OrderSelect } from '@/components/modals/place-order/OrderField';
import { useLocationOptions } from '@/hooks/useLocationOptions';
import { useSetAutoVerified, useSetCompanyEmployee, useSetProviderAreas, useSetProviderProfile, useSetProviderSkills } from '@/hooks/useAdminMember';
import { catalogService } from '@/services/catalog.service';
import { servicesService } from '@/services/services.service';
import { MemberDetails, ProviderSection } from '@/types/admin-member.types';
import { Service } from '@/types/service.types';
import { AreaPicker } from './AdminKycFillPanel';
import { Section } from './MemberParts';

const inputClass = 'h-[44px] w-full rounded-[10px] border border-line bg-white px-[12px] text-[14px] font-medium text-ink outline-none focus:border-primary';
const saveClass =
  'mx-auto mt-[12px] block h-[40px] w-fit min-w-[220px] cursor-pointer rounded-[10px] border border-chip bg-white px-[24px] text-[14px] font-semibold text-ink disabled:cursor-not-allowed disabled:text-faint';
const subTitle = 'mt-[20px] mb-[6px] text-[13px] font-semibold text-ink';

/*
 * Admin only (owner, 2026-12-09): a provider's setup, filled in by the admin for the provider.
 * - Permanent (company employee): 100% commission; orders only in their own upazilas; no technicians.
 * - Auto-verified: gets orders as if KYC were verified.
 * - Name, company name, address area, work upazilas and services, each saved on its own button.
 * Rules: docs/permanent-providers.md.
 */
export function ProviderSetupControl({ adminId, member }: { adminId: string; member: MemberDetails }) {
  const provider = member.provider as ProviderSection;
  return (
    <Section title="প্রোভাইডার সেটআপ (Admin)">
      <SetupSwitch
        adminId={adminId}
        memberId={member.id}
        kind="company-employee"
        isOn={Boolean(provider.isCompanyEmployee)}
        title="পার্মানেন্ট প্রোভাইডার"
        hint={
          provider.isCompanyEmployee
            ? 'চালু · কোম্পানির কর্মী: কমিশন 100%, টিপস নিজের, শুধু নিজের উপজেলার অর্ডার পাবে।'
            : 'বন্ধ · সাধারণ প্রোভাইডার। টেকনিশিয়ান থাকলে চালু করা যাবে না।'
        }
      />
      <SetupSwitch
        adminId={adminId}
        memberId={member.id}
        kind="auto-verified"
        isOn={Boolean(provider.isAutoVerified)}
        title="অটো-ভেরিফাইড"
        hint={provider.isAutoVerified ? 'চালু · KYC ছাড়াই ভেরিফাইড হিসেবে অর্ডার পাবে।' : 'বন্ধ · KYC ভেরিফাই হলে তবেই অর্ডার পাবে।'}
      />
      <ProfileEditor adminId={adminId} member={member} companyName={provider.companyName} />
      {/* Each key is named, so an empty list (no areas, no skills) does not give both editors the same empty key. */}
      <AreasEditor key={`areas:${provider.areas.map((area) => area.upazilaId).join(',')}`} adminId={adminId} memberId={member.id} saved={provider.areas} />
      <SkillsEditor key={`skills:${(provider.skillIds ?? []).join(',')}`} adminId={adminId} memberId={member.id} savedIds={provider.skillIds ?? []} />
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
  const save = useSetProviderProfile(adminId, member.id);
  const [name, setName] = useState(member.name ?? '');
  const [company, setCompany] = useState(companyName ?? '');
  const [districtId, setDistrictId] = useState<number | null>(member.districtId ?? null);
  const [upazilaId, setUpazilaId] = useState<number | null>(member.upazilaId ?? null);
  const { districts, upazilas } = useLocationOptions(districtId);
  const canSave = name.trim().length > 0 && (districtId === null) === (upazilaId === null) && !save.isPending;

  return (
    <div>
      <p className={subTitle}>নাম, কোম্পানি ও ঠিকানা</p>
      <div className="flex flex-col gap-[8px]">
        <input value={name} onChange={(event) => setName(event.target.value)} placeholder="নাম" aria-label="নাম" className={inputClass} />
        <input value={company} onChange={(event) => setCompany(event.target.value)} placeholder="কোম্পানির নাম (ঐচ্ছিক)" aria-label="কোম্পানির নাম" className={inputClass} />
        <OrderSelect
          icon={Location01Icon}
          placeholder="জেলা"
          value={districtId ? String(districtId) : ''}
          options={districts.map((item) => ({ value: String(item.id), label: item.bnName || item.name }))}
          onChange={(value) => {
            setDistrictId(value ? Number(value) : null);
            setUpazilaId(null);
          }}
        />
        <OrderSelect
          icon={Location01Icon}
          placeholder="উপজেলা"
          value={upazilaId ? String(upazilaId) : ''}
          disabled={!districtId}
          options={upazilas.map((item) => ({ value: String(item.id), label: item.bnName || item.name }))}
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
          {save.isPending ? 'সেভ হচ্ছে...' : 'প্রোফাইল সেভ করুন'}
        </button>
      </div>
    </div>
  );
}

type Area = { districtId: number; upazilaId: number; name?: string | null };

function AreasEditor({ adminId, memberId, saved }: { adminId: string; memberId: string; saved: Area[] }) {
  const save = useSetProviderAreas(adminId, memberId);
  const [areas, setAreas] = useState<Area[]>(saved);

  return (
    <div>
      <p className={subTitle}>কাজের উপজেলা</p>
      <AreaPicker areas={areas} onChange={setAreas} />
      <button
        type="button"
        disabled={areas.length === 0 || save.isPending}
        onClick={() => save.mutate(areas.map(({ districtId, upazilaId }) => ({ districtId, upazilaId })))}
        className={saveClass}
      >
        {save.isPending ? 'সেভ হচ্ছে...' : 'এলাকা সেভ করুন'}
      </button>
    </div>
  );
}

/* The same choice as the provider's own "Services I offer": a category, then its main services; a main service on = all its sub-services. */
function SkillsEditor({ adminId, memberId, savedIds }: { adminId: string; memberId: string; savedIds: string[] }) {
  const save = useSetProviderSkills(adminId, memberId);
  const { data: services = [], isLoading: isLoadingServices } = useQuery<Service[]>({ queryKey: ['provider-skill-services'], queryFn: () => servicesService.getServices(), staleTime: 0 });
  const { data: groups = [] } = useQuery({ queryKey: ['catalog-groups'], queryFn: catalogService.getGroups, staleTime: 60_000 });
  const { data: mainServices = [] } = useQuery({ queryKey: ['provider-skill-main-services'], queryFn: () => catalogService.getMainServices(), staleTime: 0 });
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
      <p className={subTitle}>সার্ভিস (স্কিল)</p>
      <select
        value={groupId ?? ''}
        onChange={(event) => setGroupId(event.target.value || null)}
        aria-label="ক্যাটাগরি"
        className={`cursor-pointer ${inputClass}`}
      >
        <option value="">{isLoadingServices ? 'লোড হচ্ছে...' : 'ক্যাটাগরি বেছে নিন'}</option>
        {groups.map((group) => (
          <option key={group.id} value={group.id}>
            {group.nameBn ? `${group.nameBn} (${group.name})` : group.name}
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
      <p className="mt-[8px] text-[12px] font-medium text-muted">{chosenCount === 0 ? 'কোনো সার্ভিস বাছাই হয়নি' : `${chosenCount}টি সার্ভিস বাছাই করা`}</p>
      <button type="button" disabled={save.isPending || isLoadingServices} onClick={() => save.mutate([...selectedIds])} className={saveClass}>
        {save.isPending ? 'সেভ হচ্ছে...' : 'সার্ভিস সেভ করুন'}
      </button>
    </div>
  );
}
