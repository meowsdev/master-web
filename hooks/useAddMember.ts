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

const LABEL: Record<SupportMemberRole, string> = { PARTNER: 'Partner', SPECIALIST: 'Specialist', CLIENT: 'Client' };

/**
 * Form state for adding a partner, specialist or client. Rules (one role per number, a real district and
 * upazila pair, who may create specialists) live in the backend; this only gathers the fields and says what
 * is still missing. On success the new person is opened in the chat list.
 */
export function useAddMember(adminId: string, role: SupportMemberRole, onDone: () => void) {
  const queryClient = useQueryClient();
  const selectMember = useSupportChatStore((state) => state.select);
  const [phone, setPhone] = useState('');
  const [name, setName] = useState('');
  const [companyName, setCompanyName] = useState('');
  const [partnerProfileId, setPartnerProfileId] = useState('');
  const [address, setAddress] = useState('');
  const [serviceIds, setServiceIds] = useState<string[]>([]);
  const [districtId, setDistrictId] = useState<number | null>(null);
  const [upazilaId, setUpazilaId] = useState<number | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const locations = useLocationOptions(districtId);

  /*
   * What the office must fill in (owner, 2026-12-10). A specialist never signs up themselves, so the whole form is
   * theirs: name, number, district, upazila, workshop / home address and what they are expert in. A client only
   * needs their number and their home address (no address, no order); everything else they add themselves. A
   * partner is created by number here and then the whole partner application form opens on them.
   */
  const isSpecialist = role === 'SPECIALIST';
  const isClient = role === 'CLIENT';
  const missing = [
<<<<<<< Updated upstream
    !(phone !== '' && isValidPhoneNumber(phone)) && 'ফোন নম্বর',
    isSpecialist && !name.trim() && 'নাম',
    isSpecialist && districtId === null && 'জেলা',
    isSpecialist && upazilaId === null && 'উপজেলা',
    isSpecialist && !address.trim() && 'ওয়ার্কশপ / বাসার ঠিকানা',
    isSpecialist && serviceIds.length === 0 && 'দক্ষতা (সার্ভিস)',
    isClient && !address.trim() && 'বাসার ঠিকানা',
    (districtId === null) !== (upazilaId === null) && 'উপজেলা',
=======
    !(phone !== '' && isValidPhoneNumber(phone)) && 'Phone number',
    isSpecialist && !name.trim() && 'Name',
    isSpecialist && districtId === null && 'District',
    isSpecialist && upazilaId === null && 'Upazila',
    isSpecialist && !address.trim() && 'Workshop / home address',
    isSpecialist && serviceIds.length === 0 && 'Expertise (services)',
    isClient && !address.trim() && 'Home address',
    (districtId === null) !== (upazilaId === null) && 'Upazila',
>>>>>>> Stashed changes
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
      if (role === 'SPECIALIST') {
        const specialist = await adminMembersService.createSpecialist({
          mobileNumber: phone,
          name: name.trim(),
          ...(partnerProfileId ? { partnerAgencyId: partnerProfileId } : {}),
          ...(districtId !== null && upazilaId !== null ? { districtId, upazilaId } : {}),
          ...(address.trim() ? { address: address.trim() } : {}),
          ...(serviceIds.length > 0 ? { serviceIds } : {}),
        });
        memberId = specialist.userId;
      } else {
        const created = await adminMembersService.createMember(role, {
          mobileNumber: phone,
          ...(name.trim() ? { name: name.trim() } : {}),
          ...(role === 'PARTNER' && companyName.trim() ? { companyName: companyName.trim() } : {}),
          ...(districtId !== null && upazilaId !== null ? { districtId, upazilaId } : {}),
          ...(address.trim() ? { address: address.trim() } : {}),
        });
        memberId = created.id;
      }
      void queryClient.invalidateQueries({ queryKey: ['support-directory', adminId] });
      void queryClient.invalidateQueries({ queryKey: ['admin-partners'] });
      selectMember({ id: memberId, role, name: name.trim() || phone, roleLabel: LABEL[role], photo: null });
      if (role === 'PARTNER') {
        // A new partner gets no orders until verified: go straight on to filling in and verifying their KYC.
<<<<<<< Updated upstream
        toast.success('Partner added. এখন তার KYC পূরণ করে ভেরিফাই করুন।');
=======
        toast.success('Partner added. Now fill in their KYC and verify them.');
>>>>>>> Stashed changes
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
    partnerProfileId, setPartnerProfileId,
    address, setAddress, serviceIds, setServiceIds,
    locations, districtId, selectDistrict, upazilaId, setUpazilaId,
    missing, isSaving, save,
  };
}
