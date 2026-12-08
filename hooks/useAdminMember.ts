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
      void queryClient.invalidateQueries({ queryKey: ['admin-providers'] });
      toast.success('Done');
    },
    onError: (error: unknown) => {
      const message = (error as { response?: { data?: { message?: string | string[] } } })?.response?.data?.message;
      toast.error((Array.isArray(message) ? message[0] : message) ?? 'Could not complete the action');
    },
  });
}

/** Sets a provider's own commission percent (admin only). */
export function useSetProviderCommission(adminId: string, memberId: string) {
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

/** Moves a technician to another provider (or to none). The backend refuses while they have a job running. */
export function useChangeTechnicianProvider(adminId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ technicianProfileId, providerProfileId }: { technicianProfileId: string; providerProfileId: string | null }) =>
      adminMembersService.changeTechnicianProvider(technicianProfileId, providerProfileId),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['admin-member', adminId] });
      void queryClient.invalidateQueries({ queryKey: ['admin-providers'] });
      // A provider's own details list their technicians.
      toast.success('Provider changed');
    },
    onError: (error: unknown) => {
      const message = (error as { response?: { data?: { message?: string | string[] } } })?.response?.data?.message;
      toast.error((Array.isArray(message) ? message[0] : message) ?? 'Could not change the provider');
    },
  });
}

/** Sets a provider's charge on orders they create themselves, or null for the global rule (admin only). */
export function useSetProviderOwnOrderCharge(adminId: string, memberId: string) {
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

/** Turns a provider's auto-approval (after an hour unanswered) on or off (admin only). */
export function useSetProviderAutoApprove(adminId: string, memberId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (enabled: boolean) => adminMembersService.setAutoApprove(memberId, enabled),
    onSuccess: (details) => {
      queryClient.setQueryData(['admin-member', adminId, memberId], details);
      toast.success(details.provider?.autoApproveRequests ? 'অটো-অনুমোদন চালু হয়েছে' : 'অটো-অনুমোদন বন্ধ হয়েছে');
    },
    onError: (error: unknown) => {
      const message = (error as { response?: { data?: { message?: string | string[] } } })?.response?.data?.message;
      toast.error((Array.isArray(message) ? message[0] : message) ?? 'Could not save');
    },
  });
}

/** One admin edit of a provider's setup (Permanent, auto-verified, profile, areas, skills): the panel updates from the answer. */
function useProviderSetupMutation<T>(adminId: string, memberId: string, run: (value: T) => Promise<MemberDetails>, done: (details: MemberDetails) => string) {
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
  useProviderSetupMutation(adminId, memberId, (enabled: boolean) => adminMembersService.setCompanyEmployee(memberId, enabled), (details) =>
    details.provider?.isCompanyEmployee ? 'পার্মানেন্ট প্রোভাইডার করা হয়েছে' : 'পার্মানেন্ট বন্ধ হয়েছে',
  );

export const useSetAutoVerified = (adminId: string, memberId: string) =>
  useProviderSetupMutation(adminId, memberId, (enabled: boolean) => adminMembersService.setAutoVerified(memberId, enabled), (details) =>
    details.provider?.isAutoVerified ? 'অটো-ভেরিফাইড চালু হয়েছে' : 'অটো-ভেরিফাইড বন্ধ হয়েছে',
  );

export const useSetProviderProfile = (adminId: string, memberId: string) =>
  useProviderSetupMutation(adminId, memberId, (profile: Parameters<typeof adminMembersService.setProviderProfile>[1]) => adminMembersService.setProviderProfile(memberId, profile), () => 'প্রোফাইল সেভ হয়েছে');

export const useSetProviderAreas = (adminId: string, memberId: string) =>
  useProviderSetupMutation(adminId, memberId, (areas: Array<{ districtId: number; upazilaId: number }>) => adminMembersService.setProviderAreas(memberId, areas), () => 'কাজের এলাকা সেভ হয়েছে');

export const useSetProviderSkills = (adminId: string, memberId: string) =>
  useProviderSetupMutation(adminId, memberId, (serviceIds: string[]) => adminMembersService.setProviderSkills(memberId, serviceIds), () => 'সার্ভিস সেভ হয়েছে');

const apiMessage = (error: unknown, fallback: string) => {
  const message = (error as { response?: { data?: { message?: string | string[] } } })?.response?.data?.message;
  return (Array.isArray(message) ? message[0] : message) ?? fallback;
};

/** Any office staff: adds a technician to this provider's team; the provider's details are read again. */
export function useAddProviderTechnician(adminId: string, providerUserId: string, onAdded?: () => void) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: { mobileNumber: string; name: string }) => adminMembersService.addProviderTechnician(providerUserId, input),
    onSuccess: (technician) => {
      void queryClient.invalidateQueries({ queryKey: ['admin-member', adminId] });
      toast.success(`${technician.name} প্রোভাইডারের টিমে যোগ হয়েছে`);
      onAdded?.();
    },
    onError: (error: unknown) => toast.error(apiMessage(error, 'যোগ করা যায়নি')),
  });
}

/** Any office staff: takes a technician out of this provider's team (their account stays). Refused while they have a job running. */
export function useRemoveProviderTechnician(adminId: string, providerUserId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (technicianProfileId: string) => adminMembersService.removeProviderTechnician(providerUserId, technicianProfileId),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['admin-member', adminId] });
      void queryClient.invalidateQueries({ queryKey: ['admin-providers'] });
      toast.success('টেকনিশিয়ানকে এই প্রোভাইডারের টিম থেকে সরানো হয়েছে');
    },
    onError: (error: unknown) => toast.error(apiMessage(error, 'সরানো যায়নি')),
  });
}
