'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { translate } from '@/lib/i18n';
import { toast } from 'sonner';
import { adminMembersService } from '@/services/admin-members.service';
import { MemberDetails, ModerationAction } from '@/types/admin-member.types';

/* Keys carry the admin's user id (AGENTS.md §7), so a signed-out admin's lookups never reach the next one. */
export function useAdminMember(adminId: string, memberId: string) {
  return useQuery({
    queryKey: ['admin-member', adminId, memberId],
    queryFn: () => adminMembersService.getDetails(memberId),
    refetchInterval: 60000,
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
      toast.success(translate('Done'));
    },
    onError: (error: unknown) => {
      const message = (error as { response?: { data?: { message?: string | string[] } } })?.response?.data?.message;
      toast.error((Array.isArray(message) ? message[0] : message) ?? translate('Could not complete the action'));
    },
  });
}

/** Sets a partner's own commission percent (admin only). */
export function useSetPartnerDueLimit(adminId: string, memberId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (dueLimit: number | null) => adminMembersService.setDueLimit(memberId, dueLimit),
    onSuccess: (details) => {
      queryClient.setQueryData(['admin-member', adminId, memberId], details);
      toast.success(translate('Due limit saved'));
    },
    onError: (error: unknown) => {
      const message = (error as { response?: { data?: { message?: string | string[] } } })?.response?.data?.message;
      toast.error((Array.isArray(message) ? message[0] : message) ?? translate('Could not save the due limit'));
    },
  });
}

export function useSetPartnerCommission(adminId: string, memberId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (commissionRate: number | null) => adminMembersService.setCommission(memberId, commissionRate),
    onSuccess: (details) => {
      queryClient.setQueryData(['admin-member', adminId, memberId], details);
      toast.success(translate('Commission saved'));
    },
    onError: (error: unknown) => {
      const message = (error as { response?: { data?: { message?: string | string[] } } })?.response?.data?.message;
      toast.error((Array.isArray(message) ? message[0] : message) ?? translate('Could not save the commission'));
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
      toast.success(translate('Partner changed'));
    },
    onError: (error: unknown) => {
      const message = (error as { response?: { data?: { message?: string | string[] } } })?.response?.data?.message;
      toast.error((Array.isArray(message) ? message[0] : message) ?? translate('Could not change the partner'));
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
      toast.success(translate('Own-order charge saved'));
    },
    onError: (error: unknown) => {
      const message = (error as { response?: { data?: { message?: string | string[] } } })?.response?.data?.message;
      toast.error((Array.isArray(message) ? message[0] : message) ?? translate('Could not save the charge'));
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
      toast.success(translate(details.partner?.autoApproveRequests ? 'Auto-approval is on' : 'Auto-approval is off'));
    },
    onError: (error: unknown) => {
      const message = (error as { response?: { data?: { message?: string | string[] } } })?.response?.data?.message;
      toast.error((Array.isArray(message) ? message[0] : message) ?? translate('Could not save'));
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
      toast.success(translate(done(details)));
    },
    onError: (error: unknown) => {
      const message = (error as { response?: { data?: { message?: string | string[] } } })?.response?.data?.message;
      toast.error((Array.isArray(message) ? message[0] : message) ?? translate('Could not save'));
    },
  });
}

export const useSetCompanyEmployee = (adminId: string, memberId: string) =>
  usePartnerSetupMutation(adminId, memberId, (enabled: boolean) => adminMembersService.setCompanyEmployee(memberId, enabled), (details) =>
    details.partner?.isCompanyEmployee ? 'Made a permanent partner' : 'Permanent turned off',
  );

export const useSetAutoVerified = (adminId: string, memberId: string) =>
  usePartnerSetupMutation(adminId, memberId, (enabled: boolean) => adminMembersService.setAutoVerified(memberId, enabled), (details) =>
    details.partner?.isAutoVerified ? 'Auto-verified is on' : 'Auto-verified is off',
  );

/** Admin only: the member's paid verification, which turns their tick blue (owner, 2026-12-17). */
export const useSetPayVerified = (adminId: string, memberId: string) =>
  usePartnerSetupMutation(adminId, memberId, (enabled: boolean) => adminMembersService.setPayVerified(memberId, enabled), (details) =>
    details.isPayVerified ? 'Paid verification is on' : 'Paid verification is off',
  );

export const useSetPartnerProfile = (adminId: string, memberId: string) =>
  usePartnerSetupMutation(adminId, memberId, (profile: Parameters<typeof adminMembersService.setPartnerProfile>[1]) => adminMembersService.setPartnerProfile(memberId, profile), () => 'Profile saved');

export const useSetPartnerAreas = (adminId: string, memberId: string) =>
  usePartnerSetupMutation(adminId, memberId, (areas: Array<{ districtId: number; upazilaId: number }>) => adminMembersService.setPartnerAreas(memberId, areas), () => 'Work areas saved');

/*
 * Admin: replaces the services a partner works in. It says how many were actually saved, not just "saved"
 * (owner, 2026-12-29: it reported success and the list came back empty). The server keeps only services that are
 * still live, so a service that was removed or turned off is dropped — and that is now said out loud, the same
 * way the partner's own picker says it.
 */
export function useSetPartnerSkills(adminId: string, memberId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (serviceIds: string[]) => adminMembersService.setPartnerSkills(memberId, serviceIds),
    onSuccess: (details, sentIds) => {
      queryClient.setQueryData(['admin-member', adminId, memberId], details);
      const saved = details.partner?.skillIds?.length ?? 0;
      const skipped = new Set(sentIds).size - saved;
      if (skipped > 0) {
        toast.warning(`${translate('Saved')} ${saved} ${translate('service(s).')} ${skipped} ${translate('could not be saved because they were removed or turned off. Please check your list again.')}`);
        return;
      }
      toast.success(`${translate('Saved')} ${saved} ${translate('service(s)')}`);
    },
    onError: (error: unknown) => toast.error(apiMessage(error, translate('Could not save'))),
  });
}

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
      toast.success(`${specialist.name} ${translate('joined the partner’s team')}`);
      onAdded?.();
    },
    onError: (error: unknown) => toast.error(apiMessage(error, translate('It could not be added'))),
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
      toast.success(translate("The specialist was removed from this partner's team"));
    },
    onError: (error: unknown) => toast.error(apiMessage(error, translate('It could not be removed'))),
  });
}
