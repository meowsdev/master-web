'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { adminMembersService } from '@/services/admin-members.service';
import { MemberDetails, ModerationAction } from '@/types/admin-member.types';

/* Keys carry the admin's user id (AGENTS.md §7), so a signed-out admin's lookups never reach the next one. */
export function useAdminMember(adminId: string, memberId: string) {
  return useQuery({
    queryKey: ['admin-member', adminId, memberId],
    queryFn: () => adminMembersService.getDetails(memberId),
    refetchInterval: 15000,
  });
}

export function useModerateMember(adminId: string, memberId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ action, reason }: { action: ModerationAction; reason?: string }) => adminMembersService.moderate(memberId, action, reason),
    onSuccess: (details) => {
      queryClient.setQueryData(['admin-member', adminId, memberId], details);
      // The lists show the status badge, so they refresh too.
      void queryClient.invalidateQueries({ queryKey: ['support-directory', adminId] });
      void queryClient.invalidateQueries({ queryKey: ['admin-partners'] });
      toast.success('Done');
    },
    onError: (error: unknown) => {
      const message = (error as { response?: { data?: { message?: string | string[] } } })?.response?.data?.message;
      toast.error((Array.isArray(message) ? message[0] : message) ?? 'Could not complete the action');
    },
  });
}

/** Sets a partner's own commission percent (admin only). */
export function useSetPartnerCommission(adminId: string, memberId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (commissionRate: number | null) => adminMembersService.setCommission(memberId, commissionRate),
    onSuccess: (details) => {
      queryClient.setQueryData(['admin-member', adminId, memberId], details);
      toast.success('Commission saved');
    },
    onError: (error: unknown) => {
      const message = (error as { response?: { data?: { message?: string | string[] } } })?.response?.data?.message;
      toast.error((Array.isArray(message) ? message[0] : message) ?? 'Could not save the commission');
    },
  });
}

/** Moves a specialist to another partner (or to none). The backend refuses while they have a job running. */
export function useChangeSpecialistPartner(adminId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ specialistProfileId, partnerProfileId }: { specialistProfileId: string; partnerProfileId: string | null }) =>
      adminMembersService.changeSpecialistPartner(specialistProfileId, partnerProfileId),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['admin-member', adminId] });
      void queryClient.invalidateQueries({ queryKey: ['admin-partners'] });
      // A partner's own details list their specialists.
      toast.success('Partner changed');
    },
    onError: (error: unknown) => {
      const message = (error as { response?: { data?: { message?: string | string[] } } })?.response?.data?.message;
      toast.error((Array.isArray(message) ? message[0] : message) ?? 'Could not change the partner');
    },
  });
}

/** Sets a partner's charge on orders they create themselves, or null for the global rule (admin only). */
export function useSetPartnerOwnOrderCharge(adminId: string, memberId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (rate: number | null) => adminMembersService.setOwnOrderCharge(memberId, rate),
    onSuccess: (details) => {
      queryClient.setQueryData(['admin-member', adminId, memberId], details);
      toast.success('Own-order charge saved');
    },
    onError: (error: unknown) => {
      const message = (error as { response?: { data?: { message?: string | string[] } } })?.response?.data?.message;
      toast.error((Array.isArray(message) ? message[0] : message) ?? 'Could not save the charge');
    },
  });
}

/** Turns a partner's auto-approval (after an hour unanswered) on or off (admin only). */
export function useSetPartnerAutoApprove(adminId: string, memberId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (enabled: boolean) => adminMembersService.setAutoApprove(memberId, enabled),
    onSuccess: (details) => {
      queryClient.setQueryData(['admin-member', adminId, memberId], details);
<<<<<<< Updated upstream
      toast.success(details.partner?.autoApproveRequests ? 'অটো-অনুমোদন চালু হয়েছে' : 'অটো-অনুমোদন বন্ধ হয়েছে');
=======
      toast.success(details.partner?.autoApproveRequests ? 'Auto-approval is on' : 'Auto-approval is off');
>>>>>>> Stashed changes
    },
    onError: (error: unknown) => {
      const message = (error as { response?: { data?: { message?: string | string[] } } })?.response?.data?.message;
      toast.error((Array.isArray(message) ? message[0] : message) ?? 'Could not save');
    },
  });
}

/** One admin edit of a partner's setup (Permanent, auto-verified, profile, areas, skills): the panel updates from the answer. */
function usePartnerSetupMutation<T>(adminId: string, memberId: string, run: (value: T) => Promise<MemberDetails>, done: (details: MemberDetails) => string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: run,
    onSuccess: (details) => {
      queryClient.setQueryData(['admin-member', adminId, memberId], details);
      toast.success(done(details));
    },
    onError: (error: unknown) => {
      const message = (error as { response?: { data?: { message?: string | string[] } } })?.response?.data?.message;
      toast.error((Array.isArray(message) ? message[0] : message) ?? 'Could not save');
    },
  });
}

export const useSetCompanyEmployee = (adminId: string, memberId: string) =>
  usePartnerSetupMutation(adminId, memberId, (enabled: boolean) => adminMembersService.setCompanyEmployee(memberId, enabled), (details) =>
<<<<<<< Updated upstream
    details.partner?.isCompanyEmployee ? 'পার্মানেন্ট পার্টনার করা হয়েছে' : 'পার্মানেন্ট বন্ধ হয়েছে',
=======
    details.partner?.isCompanyEmployee ? 'Made a permanent partner' : 'Permanent turned off',
>>>>>>> Stashed changes
  );

export const useSetAutoVerified = (adminId: string, memberId: string) =>
  usePartnerSetupMutation(adminId, memberId, (enabled: boolean) => adminMembersService.setAutoVerified(memberId, enabled), (details) =>
<<<<<<< Updated upstream
    details.partner?.isAutoVerified ? 'অটো-ভেরিফাইড চালু হয়েছে' : 'অটো-ভেরিফাইড বন্ধ হয়েছে',
  );

export const useSetPartnerProfile = (adminId: string, memberId: string) =>
  usePartnerSetupMutation(adminId, memberId, (profile: Parameters<typeof adminMembersService.setPartnerProfile>[1]) => adminMembersService.setPartnerProfile(memberId, profile), () => 'প্রোফাইল সেভ হয়েছে');

export const useSetPartnerAreas = (adminId: string, memberId: string) =>
  usePartnerSetupMutation(adminId, memberId, (areas: Array<{ districtId: number; upazilaId: number }>) => adminMembersService.setPartnerAreas(memberId, areas), () => 'কাজের এলাকা সেভ হয়েছে');

export const useSetPartnerSkills = (adminId: string, memberId: string) =>
  usePartnerSetupMutation(adminId, memberId, (serviceIds: string[]) => adminMembersService.setPartnerSkills(memberId, serviceIds), () => 'সার্ভিস সেভ হয়েছে');
=======
    details.partner?.isAutoVerified ? 'Auto-verified is on' : 'Auto-verified is off',
  );

export const useSetPartnerProfile = (adminId: string, memberId: string) =>
  usePartnerSetupMutation(adminId, memberId, (profile: Parameters<typeof adminMembersService.setPartnerProfile>[1]) => adminMembersService.setPartnerProfile(memberId, profile), () => 'Profile saved');

export const useSetPartnerAreas = (adminId: string, memberId: string) =>
  usePartnerSetupMutation(adminId, memberId, (areas: Array<{ districtId: number; upazilaId: number }>) => adminMembersService.setPartnerAreas(memberId, areas), () => 'Work areas saved');

export const useSetPartnerSkills = (adminId: string, memberId: string) =>
  usePartnerSetupMutation(adminId, memberId, (serviceIds: string[]) => adminMembersService.setPartnerSkills(memberId, serviceIds), () => 'Services saved');
>>>>>>> Stashed changes

const apiMessage = (error: unknown, fallback: string) => {
  const message = (error as { response?: { data?: { message?: string | string[] } } })?.response?.data?.message;
  return (Array.isArray(message) ? message[0] : message) ?? fallback;
};

/** Any office staff: adds a specialist to this partner's team; the partner's details are read again. */
export function useAddPartnerSpecialist(adminId: string, partnerUserId: string, onAdded?: () => void) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: { mobileNumber: string; name: string }) => adminMembersService.addPartnerSpecialist(partnerUserId, input),
    onSuccess: (specialist) => {
      void queryClient.invalidateQueries({ queryKey: ['admin-member', adminId] });
<<<<<<< Updated upstream
      toast.success(`${specialist.name} পার্টনারের টিমে যোগ হয়েছে`);
=======
      toast.success(`${specialist.name} joined the partner's team`);
>>>>>>> Stashed changes
      onAdded?.();
    },
    onError: (error: unknown) => toast.error(apiMessage(error, 'It could not be added')),
  });
}

/** Any office staff: takes a specialist out of this partner's team (their account stays). Refused while they have a job running. */
export function useRemovePartnerSpecialist(adminId: string, partnerUserId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (specialistProfileId: string) => adminMembersService.removePartnerSpecialist(partnerUserId, specialistProfileId),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['admin-member', adminId] });
      void queryClient.invalidateQueries({ queryKey: ['admin-partners'] });
<<<<<<< Updated upstream
      toast.success('স্পেশালিস্টকে এই পার্টনারের টিম থেকে সরানো হয়েছে');
=======
      toast.success("The specialist was removed from this partner's team");
>>>>>>> Stashed changes
    },
    onError: (error: unknown) => toast.error(apiMessage(error, 'It could not be removed')),
  });
}
