'use client';

import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { CheckmarkCircle02Icon, Home01Icon, Location01Icon, Store01Icon, UserIcon } from '@hugeicons/core-free-icons';
import { SidePanelShell } from '@/components/modals/SidePanelShell';
import { PhoneNumberField } from '@/components/modals/auth/PhoneNumberField';
import { OrderField, OrderSelect, fieldControlClass } from '@/components/modals/place-order/OrderField';
import { useAddMember } from '@/hooks/useAddMember';
import { adminService } from '@/services/admin.service';
import { SupportMemberRole } from '@/types/support-chat.types';
import { ExpertisePicker } from './ExpertisePicker';
import { AdminAddProviderPanel } from './AdminAddProviderPanel';

const TITLE: Record<SupportMemberRole, string> = { PROVIDER: 'Add provider', TECHNICIAN: 'Add technician', CUSTOMER: 'Add customer' };

const NOTE: Record<SupportMemberRole, string> = {
  PROVIDER: 'The number becomes a provider account; they sign in with it by OTP. If you choose a location it is also the area they take orders in. Next the whole provider application form opens — the very same form a provider fills in themselves — and you fill it in for them: it must be complete before they get any order.',
  TECHNICIAN: 'A technician never signs up themselves, so the whole form is filled in here: name, number, where they live, their workshop / home address and what they are expert in. They work under a provider, who you can choose now or change later.',
  CUSTOMER: 'The number becomes a customer account; they sign in with it by OTP. Their number and home address are needed to take an order; the rest they fill in themselves.',
};

/* One form to add a provider, technician or customer, opened by the + above their list. Everything is validated by the backend. */
export function AdminAddMemberPanel({ adminId, role, onClose }: { adminId: string; role: SupportMemberRole; onClose: () => void }) {
  // A provider gets the whole provider application form, the same one they fill in themselves (owner, 2026-12-10).
  if (role === 'PROVIDER') return <AdminAddProviderPanel adminId={adminId} onClose={onClose} />;
  return <AddCustomerOrTechnician adminId={adminId} role={role} onClose={onClose} />;
}

/* Customer: number and home address. Technician: the whole form (name, number, area, address, expertise). */
function AddCustomerOrTechnician({ adminId, role, onClose }: { adminId: string; role: SupportMemberRole; onClose: () => void }) {
  const form = useAddMember(adminId, role, onClose);
  // The providers a technician can be placed under.
  const { data: providers = [] } = useQuery({ queryKey: ['admin-providers'], queryFn: adminService.listProviders, enabled: role === 'TECHNICIAN' });
  const { locations } = form;
  // Which category the expertise chips are shown from (the choice itself is in the form).
  const [skillGroupId, setSkillGroupId] = useState<string | null>(null);
  const isTechnician = role === 'TECHNICIAN';
  // Where they live: every technician's, and a provider's / customer's when the office knows it.
  const areaFields = (
    <>
      <OrderSelect
        icon={CheckmarkCircle02Icon}
        placeholder={isTechnician ? 'জেলা' : 'জেলা (optional)'}
        value={form.districtId}
        options={locations.districts.map((district) => ({ value: district.id, label: district.bnName || district.name }))}
        onChange={(value) => form.selectDistrict(value ? Number(value) : null)}
      />
      <OrderSelect
        icon={Location01Icon}
        placeholder="উপজেলা"
        value={form.upazilaId}
        disabled={form.districtId === null}
        options={locations.upazilas.map((upazila) => ({ value: upazila.id, label: upazila.bnName || upazila.name }))}
        onChange={(value) => form.setUpazilaId(value ? Number(value) : null)}
      />
    </>
  );

  return (
    <SidePanelShell title={TITLE[role]} onClose={onClose}>
      <div className="pb-[24px]">
        <p className="mb-[8px] text-[13px] font-medium leading-relaxed text-muted">{NOTE[role]}</p>
        <PhoneNumberField value={form.phone} onChange={form.setPhone} />
        <OrderField icon={UserIcon}>
          <input value={form.name} onChange={(event) => form.setName(event.target.value)} maxLength={100} placeholder={role === 'TECHNICIAN' ? 'Name' : 'Name (optional)'} className={fieldControlClass} />
        </OrderField>

        {role === 'PROVIDER' && (
          <OrderField icon={Store01Icon}>
            <input value={form.companyName} onChange={(event) => form.setCompanyName(event.target.value)} maxLength={120} placeholder="Company name (optional)" className={fieldControlClass} />
          </OrderField>
        )}

        {isTechnician && (
          <OrderSelect
            icon={Store01Icon}
            placeholder="No provider yet"
            value={form.providerProfileId}
            options={providers.map((provider) => ({ value: provider.id, label: provider.companyName || provider.user.name || provider.user.username || provider.user.mobileNumber }))}
            onChange={form.setProviderProfileId}
          />
        )}

        {areaFields}

        {/* The address an order is done at: a technician's workshop or home, a customer's home (owner, 2026-12-10). */}
        {role !== 'PROVIDER' && (
          <OrderField icon={Home01Icon}>
            <input
              value={form.address}
              onChange={(event) => form.setAddress(event.target.value)}
              maxLength={300}
              placeholder={isTechnician ? 'ওয়ার্কশপ / বাসার ঠিকানা' : 'বাসার ঠিকানা'}
              className={fieldControlClass}
            />
          </OrderField>
        )}

        {/* Expertise: which services the technician works in. */}
        {isTechnician && <ExpertisePicker value={form.serviceIds} onChange={form.setServiceIds} groupId={skillGroupId} onGroupChange={setSkillGroupId} />}

        <div className="mt-[28px] flex justify-center">
          <button
            type="button"
            onClick={form.save}
            disabled={form.missing.length > 0 || form.isSaving}
            className="cursor-pointer rounded-[8px] bg-primary px-[20px] py-[8px] text-[14px] font-semibold text-white transition-colors hover:bg-primary/90 disabled:cursor-not-allowed disabled:bg-primary-disabled"
          >
            {form.isSaving ? 'Adding...' : TITLE[role]}
          </button>
        </div>
        {form.missing.length > 0 && <p className="mt-[10px] text-center text-[12px] font-medium text-muted">বাকি আছে: {form.missing.join(', ')}</p>}
      </div>
    </SidePanelShell>
  );
}
