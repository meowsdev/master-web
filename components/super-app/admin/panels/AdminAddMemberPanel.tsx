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
import { AdminAddPartnerPanel } from './AdminAddPartnerPanel';

const TITLE: Record<SupportMemberRole, string> = { PARTNER: 'Add partner', SPECIALIST: 'Add specialist', CLIENT: 'Add client' };

const NOTE: Record<SupportMemberRole, string> = {
  PARTNER: 'The number becomes a partner account; they sign in with it by OTP. If you choose a location it is also the area they take orders in. Next the whole partner application form opens — the very same form a partner fills in themselves — and you fill it in for them: it must be complete before they get any order.',
  SPECIALIST: 'A specialist never signs up themselves, so the whole form is filled in here: name, number, where they live, their workshop / home address and what they are expert in. They work under a partner, who you can choose now or change later.',
  CLIENT: 'The number becomes a client account; they sign in with it by OTP. Their number and home address are needed to take an order; the rest they fill in themselves.',
};

/* One form to add a partner, specialist or client, opened by the + above their list. Everything is validated by the backend. */
export function AdminAddMemberPanel({ adminId, role, onClose }: { adminId: string; role: SupportMemberRole; onClose: () => void }) {
  // A partner gets the whole partner application form, the same one they fill in themselves (owner, 2026-12-10).
  if (role === 'PARTNER') return <AdminAddPartnerPanel adminId={adminId} onClose={onClose} />;
  return <AddClientOrSpecialist adminId={adminId} role={role} onClose={onClose} />;
}

/* Client: number and home address. Specialist: the whole form (name, number, area, address, expertise). */
function AddClientOrSpecialist({ adminId, role, onClose }: { adminId: string; role: SupportMemberRole; onClose: () => void }) {
  const form = useAddMember(adminId, role, onClose);
  // The partners a specialist can be placed under.
  const { data: partners = [] } = useQuery({ queryKey: ['admin-partners'], queryFn: adminService.listPartners, enabled: role === 'SPECIALIST' });
  const { locations } = form;
  // Which category the expertise chips are shown from (the choice itself is in the form).
  const [skillGroupId, setSkillGroupId] = useState<string | null>(null);
  const isSpecialist = role === 'SPECIALIST';
  // Where they live: every specialist's, and a partner's / client's when the office knows it.
  const areaFields = (
    <>
      <OrderSelect
        icon={CheckmarkCircle02Icon}
<<<<<<< Updated upstream
        placeholder={isSpecialist ? 'জেলা' : 'জেলা (optional)'}
=======
        placeholder={isSpecialist ? 'District' : 'District (optional)'}
>>>>>>> Stashed changes
        value={form.districtId}
        options={locations.districts.map((district) => ({ value: district.id, label: district.name }))}
        onChange={(value) => form.selectDistrict(value ? Number(value) : null)}
      />
      <OrderSelect
        icon={Location01Icon}
        placeholder="Upazila"
        value={form.upazilaId}
        disabled={form.districtId === null}
        options={locations.upazilas.map((upazila) => ({ value: upazila.id, label: upazila.name }))}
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
          <input value={form.name} onChange={(event) => form.setName(event.target.value)} maxLength={100} placeholder={role === 'SPECIALIST' ? 'Name' : 'Name (optional)'} className={fieldControlClass} />
        </OrderField>

        {role === 'PARTNER' && (
          <OrderField icon={Store01Icon}>
            <input value={form.companyName} onChange={(event) => form.setCompanyName(event.target.value)} maxLength={120} placeholder="Company name (optional)" className={fieldControlClass} />
          </OrderField>
        )}

        {isSpecialist && (
          <OrderSelect
            icon={Store01Icon}
            placeholder="No partner yet"
            value={form.partnerProfileId}
            options={partners.map((partner) => ({ value: partner.id, label: partner.companyName || partner.user.name || partner.user.username || partner.user.mobileNumber }))}
            onChange={form.setPartnerProfileId}
          />
        )}

        {areaFields}

        {/* The address an order is done at: a specialist's workshop or home, a client's home (owner, 2026-12-10). */}
        {role !== 'PARTNER' && (
          <OrderField icon={Home01Icon}>
            <input
              value={form.address}
              onChange={(event) => form.setAddress(event.target.value)}
              maxLength={300}
<<<<<<< Updated upstream
              placeholder={isSpecialist ? 'ওয়ার্কশপ / বাসার ঠিকানা' : 'বাসার ঠিকানা'}
=======
              placeholder={isSpecialist ? 'Workshop / home address' : 'Home address'}
>>>>>>> Stashed changes
              className={fieldControlClass}
            />
          </OrderField>
        )}

        {/* Expertise: which services the specialist works in. */}
        {isSpecialist && <ExpertisePicker value={form.serviceIds} onChange={form.setServiceIds} groupId={skillGroupId} onGroupChange={setSkillGroupId} />}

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
        {form.missing.length > 0 && <p className="mt-[10px] text-center text-[12px] font-medium text-muted">Still needed: {form.missing.join(', ')}</p>}
      </div>
    </SidePanelShell>
  );
}
