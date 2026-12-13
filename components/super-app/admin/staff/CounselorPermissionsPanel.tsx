'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { SidePanelShell } from '@/components/modals/SidePanelShell';
import { LoadingState } from '@/components/ui/BrandLoader';
import { CounselorPermissionKey, CounselorPermissions } from '@/lib/roles';
import { counselorPermissionsService } from '@/services/counselor-permissions.service';

/** Every switch, grouped the way the admin's own screens are, in the words the admin sees there. */
const GROUPS: Array<{ title: string; items: Array<{ key: CounselorPermissionKey; label: string; hint: string }> }> = [
  {
    title: 'Orders',
    items: [
      { key: 'canCreateOrders', label: 'Create new orders', hint: 'Making an order for a client (the + button)' },
      { key: 'canAssignOrders', label: 'Give orders to a partner and change them', hint: 'Send to a partner, and changing a late partner' },
      { key: 'canHoldOrders', label: 'Hold / resume orders', hint: 'Pausing an order with a reason, resuming it, legal holds' },
      { key: 'canChangeOrderStatus', label: 'Change the order status', hint: 'Setting any status, deciding hold/cancel requests' },
      { key: 'canSendToRevision', label: 'Send for revision', hint: 'Sending a completed order back within 7 days' },
      { key: 'canReviewExpenses', label: 'Review job costs', hint: 'Changing and approving the cost of parts' },
      { key: 'canIssueQuotations', label: 'Quotations', hint: 'Creating quotation orders and changing prices' },
      { key: 'canHandoverOrders', label: 'Hand an order to another counselor', hint: 'Giving responsibility for an order to another counselor' },
    ],
  },
  {
    title: 'Partners and clients',
    items: [
      { key: 'canChatWithMembers', label: 'Support chat and calls', hint: 'The Partners / Specialists / Clients tabs; support calls ring for them' },
      { key: 'canViewMemberDetails', label: 'See member details', hint: 'Orders, reviews, restrictions' },
      { key: 'canAddMembers', label: 'Add new members', hint: 'Adding partners, specialists and clients' },
      { key: 'canBanMembers', label: 'Ban / unban', hint: 'Blocking and banning members' },
      { key: 'canManageSpecialists', label: 'Manage specialists', hint: 'Adding specialists, moving them to another partner, putting them on an order' },
      { key: 'canSeePhoneNumbers', label: 'See full phone numbers', hint: 'While it is off, part of the number stays hidden' },
      { key: 'canModerateReviews', label: 'Hide / show reviews', hint: 'Moderating client reviews' },
    ],
  },
  {
    title: 'Verification and levels',
    items: [
      { key: 'canViewKyc', label: 'See the KYC', hint: 'NID pictures, family contact number' },
      { key: 'canReviewKyc', label: 'Approve / reject the KYC', hint: 'Verifying a partner, the terms' },
      // Level switches hidden with the levels view (owner, 2026-12-07).
    ],
  },
  {
    title: 'Money',
    items: [
      { key: 'canManagePayouts', label: 'Manage withdrawals', hint: "Marking a partner's withdrawal paid or rejecting it" },
      { key: 'canManageDues', label: 'Manage dues', hint: 'Who owes what, and reminders' },
      { key: 'canViewEarnings', label: 'See the earnings', hint: "The platform's commission income" },
      { key: 'canSetCommission', label: 'Set the commission', hint: "A partner's commission, auto-approval, the platform rate" },
    ],
  },
  {
    title: 'App and company',
    items: [
      { key: 'canManageServices', label: 'Manage services', hint: 'Creating and editing services and main services' },
      { key: 'canSendBroadcasts', label: 'Message everyone', hint: 'Sending offers and notices' },
      { key: 'canManageWelcomeBanner', label: 'Welcome banner', hint: 'The banner slides shown when logged out' },
      { key: 'canEditCompanyProfile', label: 'Company profile', hint: 'About Us, company reviews, the Custom card wording' },
    ],
  },
];

/*
 * Admin, in the Staff tab: what every counselor may do, one switch each. A counselor always sees every order and its
 * chat; each switch adds one part of the admin's work (its tab or buttons appear for them, and the server allows it).
 * Saved at once; counselors see the change within a minute. Managing staff and these switches stay admin-only.
 */
export function CounselorPermissionsPanel({ adminId, onClose }: { adminId: string; onClose: () => void }) {
  const queryClient = useQueryClient();
  const key = ['counselor-permissions-admin', adminId];
  const { data: permissions, isLoading } = useQuery({ queryKey: key, queryFn: counselorPermissionsService.get });

  const save = useMutation({
    mutationFn: (change: CounselorPermissions) => counselorPermissionsService.update(change),
    onMutate: async (change) => {
      await queryClient.cancelQueries({ queryKey: key });
      const before = queryClient.getQueryData<CounselorPermissions>(key);
      queryClient.setQueryData<CounselorPermissions>(key, { ...before, ...change });
      return { before };
    },
    onError: (_error, _change, context) => {
      queryClient.setQueryData(key, context?.before);
      toast.error('The permissions were not saved, try again');
    },
    onSuccess: (saved) => queryClient.setQueryData(key, saved),
  });

  const onCount = permissions ? Object.values(permissions).filter(Boolean).length : 0;

  return (
    <SidePanelShell title="Counselor permissions" onClose={onClose}>
      <p className="mb-[12px] text-[13px] font-medium leading-relaxed text-muted">
        The same rules apply to every counselor. They always see every order and its chat; whatever you turn on below gives them that tab and button. Turning it off hides it from them and the server blocks it too. Managing staff and these permissions belong to admins only.
      </p>
      {isLoading && <LoadingState />}
      {permissions && (
        <>
          <p className="mb-[8px] text-[13px] font-semibold text-ink">{onCount} turned on</p>
          {GROUPS.map((group) => (
            <section key={group.title} className="mb-[12px] overflow-hidden rounded-[14px] border border-line bg-white">
              <p className="px-[14px] pb-[4px] pt-[12px] text-[12px] font-semibold text-muted">{group.title}</p>
              {group.items.map((item) => {
                const isOn = permissions[item.key] === true;
                return (
                  <label key={item.key} className="flex cursor-pointer items-center gap-[12px] border-t border-line px-[14px] py-[10px] first-of-type:border-t-0">
                    <span className="flex min-w-0 flex-1 flex-col">
                      <span className="text-[14px] font-semibold text-ink">{item.label}</span>
                      <span className="text-[12px] font-medium text-muted">{item.hint}</span>
                    </span>
                    <button
                      type="button"
                      role="switch"
                      aria-checked={isOn}
                      aria-label={item.label}
                      onClick={() => save.mutate({ [item.key]: !isOn })}
                      className={`relative h-[22px] w-[40px] shrink-0 cursor-pointer rounded-full transition-colors ${isOn ? 'bg-primary' : 'bg-muted/40'}`}
                    >
                      <span className={`absolute top-[3px] size-[16px] rounded-full bg-white shadow transition-all ${isOn ? 'left-[21px]' : 'left-[3px]'}`} />
                    </button>
                  </label>
                );
              })}
            </section>
          ))}
        </>
      )}
    </SidePanelShell>
  );
}
