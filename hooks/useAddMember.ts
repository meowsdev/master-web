'use client';

import { useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { isValidPhoneNumber } from 'react-phone-number-input/mobile';
import { useLocationOptions } from '@/hooks/useLocationOptions';
import { adminMembersService } from '@/services/admin-members.service';
import { useSupportChatStore } from '@/store/useSupportChatStore';
import { useOrderPanelStore } from '@/store/useOrderPanelStore';
import { SupportMemberRole } from '@/types/support-chat.types';

const LABEL: Record<SupportMemberRole, string> = { PROVIDER: 'Provider', TECHNICIAN: 'Technician', CUSTOMER: 'Customer' };

/**
 * Form state for adding a provider, technician or customer. Rules (one role per number, a real district and
 * upazila pair, who may create technicians) live in the backend; this only gathers the fields and says what
 * is still missing. On success the new person is opened in the chat list.
 */
export function useAddMember(adminId: string, role: SupportMemberRole, onDone: () => void) {
  const queryClient = useQueryClient();
  const selectMember = useSupportChatStore((state) => state.select);
  const [phone, setPhone] = useState('');
  const [name, setName] = useState('');
  const [companyName, setCompanyName] = useState('');
  const [providerProfileId, setProviderProfileId] = useState('');
  const [address, setAddress] = useState('');
  const [serviceIds, setServiceIds] = useState<string[]>([]);
  const [districtId, setDistrictId] = useState<number | null>(null);
  const [upazilaId, setUpazilaId] = useState<number | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const locations = useLocationOptions(districtId);

  /*
   * What the office must fill in (owner, 2026-12-10). A technician never signs up themselves, so the whole form is
   * theirs: name, number, district, upazila, workshop / home address and what they are expert in. A customer only
   * needs their number and their home address (no address, no order); everything else they add themselves. A
   * provider is created by number here and then the whole provider application form opens on them.
   */
  const isTechnician = role === 'TECHNICIAN';
  const isCustomer = role === 'CUSTOMER';
  const missing = [
    !(phone !== '' && isValidPhoneNumber(phone)) && 'ফোন নম্বর',
    isTechnician && !name.trim() && 'নাম',
    isTechnician && districtId === null && 'জেলা',
    isTechnician && upazilaId === null && 'উপজেলা',
    isTechnician && !address.trim() && 'ওয়ার্কশপ / বাসার ঠিকানা',
    isTechnician && serviceIds.length === 0 && 'দক্ষতা (সার্ভিস)',
    isCustomer && !address.trim() && 'বাসার ঠিকানা',
    (districtId === null) !== (upazilaId === null) && 'উপজেলা',
  ].filter((field): field is string => Boolean(field));

  const selectDistrict = (next: number | null) => {
    setDistrictId(next);
    setUpazilaId(null);
  };

  const save = async () => {
    if (missing.length > 0 || isSaving) return;
    setIsSaving(true);
    try {
      let memberId: string;
      if (role === 'TECHNICIAN') {
        const technician = await adminMembersService.createTechnician({
          mobileNumber: phone,
          name: name.trim(),
          ...(providerProfileId ? { providerAgencyId: providerProfileId } : {}),
          ...(districtId !== null && upazilaId !== null ? { districtId, upazilaId } : {}),
          ...(address.trim() ? { address: address.trim() } : {}),
          ...(serviceIds.length > 0 ? { serviceIds } : {}),
        });
        memberId = technician.userId;
      } else {
        const created = await adminMembersService.createMember(role, {
          mobileNumber: phone,
          ...(name.trim() ? { name: name.trim() } : {}),
          ...(role === 'PROVIDER' && companyName.trim() ? { companyName: companyName.trim() } : {}),
          ...(districtId !== null && upazilaId !== null ? { districtId, upazilaId } : {}),
          ...(address.trim() ? { address: address.trim() } : {}),
        });
        memberId = created.id;
      }
      void queryClient.invalidateQueries({ queryKey: ['support-directory', adminId] });
      void queryClient.invalidateQueries({ queryKey: ['admin-providers'] });
      selectMember({ id: memberId, role, name: name.trim() || phone, roleLabel: LABEL[role], photo: null });
      if (role === 'PROVIDER') {
        // A new provider gets no orders until verified: go straight on to filling in and verifying their KYC.
        toast.success('Provider added. এখন তার KYC পূরণ করে ভেরিফাই করুন।');
        useOrderPanelStore.getState().open(memberId, 'adminKycFill');
      } else {
        toast.success(`${LABEL[role]} added`);
        onDone();
      }
    } catch (error) {
      const message = (error as { response?: { data?: { message?: string | string[] } } })?.response?.data?.message;
      toast.error((Array.isArray(message) ? message[0] : message) ?? `Could not add the ${role.toLowerCase()}`);
    } finally {
      setIsSaving(false);
    }
  };

  return {
    phone, setPhone, name, setName, companyName, setCompanyName,
    providerProfileId, setProviderProfileId,
    address, setAddress, serviceIds, setServiceIds,
    locations, districtId, selectDistrict, upazilaId, setUpazilaId,
    missing, isSaving, save,
  };
}
