'use client';

import { ReactNode, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useSupportDirectory } from '@/hooks/useSupportChat';
import { providerKycService } from '@/services/provider-kyc.service';
import { useStaffPermissions } from '@/hooks/useStaffPermissions';
import { useOrderPanelStore } from '@/store/useOrderPanelStore';
import { useSupportChatStore } from '@/store/useSupportChatStore';
import { User } from '@/types/auth.types';
import { SupportMemberRole, SupportMessageType } from '@/types/support-chat.types';
import { CustomerSidebarTop } from '../CustomerSidebarTop';
import { StaffSidebarHeader } from '../admin/AdminProfileHeader';
import { SupportAvatar } from './SupportAvatar';
import { bnNumber } from '../provider/earnings/earnings-format';
import { KYC_REQUEST_FILTER, matchesMemberFilter, MEMBER_STATUS_FILTERS, memberStatusLabel, PROVIDER_STATUS_FILTERS } from './member-status';
import { supportMessagePreview } from '@/lib/support-message';
import { parseCallLog } from '@/lib/call/call-log';
import { CallLogPreview } from '@/components/call/CallLogPreview';

interface SupportDirectorySidebarProps {
  user: User;
  role: SupportMemberRole;
  onMemberOpened: () => void;
  onOpenAuth: () => void;
  /** Under the header, above the search: the Support page's broadcast button and list tabs. */
  topSlot?: ReactNode;
}

/** "আজ", "১ দিন", "৫ দিন": how long a verification has waited. */
const waitedLabel = (submittedAt: string | null | undefined) => {
  if (!submittedAt) return 'অপেক্ষমান';
  const days = Math.floor((Date.now() - new Date(submittedAt).getTime()) / (24 * 60 * 60 * 1000));
  return days < 1 ? 'আজ আবেদন করেছেন' : `${bnNumber(days)} দিন ধরে অপেক্ষা করছেন`;
};

const LABELS: Record<SupportMemberRole, { plural: string; placeholder: string }> = {
  PROVIDER: { plural: 'providers', placeholder: 'Search providers...' },
  TECHNICIAN: { plural: 'technicians', placeholder: 'Search technicians...' },
  CUSTOMER: { plural: 'customers', placeholder: 'Search customers...' },
};

const ROLE_LABELS: Record<string, string> = { PROVIDER: 'Provider', TECHNICIAN: 'Technician', CUSTOMER: 'Customer' };

/* Staff's left list: every provider or customer, people you already talk to first, with an unread badge. */
export function SupportDirectorySidebar({ user, role, onMemberOpened, onOpenAuth, topSlot }: SupportDirectorySidebarProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [activeFilterChip, setActiveFilterChip] = useState('All');
  const { data: members = [], isLoading } = useSupportDirectory(user.id, role, searchQuery);
  const selected = useSupportChatStore((state) => state.selected);
  const select = useSupportChatStore((state) => state.select);
  const labels = LABELS[role];
  const openPanel = useOrderPanelStore((state) => state.open);
  const { canAddMembers, canManageTechnicians, canViewMemberDetails, canViewKyc } = useStaffPermissions();
  /*
   * Providers' "Verification request" chip is where waiting applications are handled (owner, 2026-12-07: the separate
   * "অপেক্ষমান" view was merged into it): oldest first, how long each has waited, a short how-to, and a row opens the
   * documents on the right to Approve / Reject.
   */
  const isRequestsView = role === 'PROVIDER' && activeFilterChip === KYC_REQUEST_FILTER;
  // The server's count: the same query (and number) as the rail's badge. The loaded list's own count until it comes.
  const { data: serverRequestCount } = useQuery({
    queryKey: ['kyc-request-count', user.id],
    queryFn: providerKycService.countRequests,
    enabled: role === 'PROVIDER' && canViewKyc,
    refetchInterval: 30000,
  });
  const visibleMembers = members
    .filter((member) => matchesMemberFilter(member, activeFilterChip))
    // Requests: the oldest waiting first, so nobody is left behind.
    .sort((a, b) => (isRequestsView ? (a.kycSubmittedAt ?? '').localeCompare(b.kycSubmittedAt ?? '') : 0));
  const filterNames = role === 'PROVIDER' ? PROVIDER_STATUS_FILTERS : MEMBER_STATUS_FILTERS;
  const requestCount = role === 'PROVIDER' ? serverRequestCount ?? members.filter((member) => member.kycStatus === 'REQUEST').length : 0;
  const isFiltered = searchQuery.trim() !== '' || activeFilterChip !== 'All';

  return (
    <>
      <CustomerSidebarTop
        isAuthenticated
        user={user}
        onOpenAuth={onOpenAuth}
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        onSearchFocus={() => {}}
        onSearchBlur={() => {}}
        activeFilterChip={activeFilterChip}
        onSelectFilterChip={setActiveFilterChip}
        categoryNames={[...filterNames]}
        chipCounts={role === 'PROVIDER' ? { [KYC_REQUEST_FILTER]: requestCount } : undefined}
        isSearchCollapsed={false}
        searchPlaceholder={labels.placeholder}
        topSlot={topSlot}
        profileSlot={
          // Adds one person of this kind. Only an admin may add a technician.
          <StaffSidebarHeader user={user} action={(role === 'TECHNICIAN' ? canManageTechnicians : canAddMembers) ? { label: `Add ${role.toLowerCase()}`, onClick: () => openPanel(role, 'adminAddMember') } : undefined} />
        }
      />

      <div className="min-h-0 flex-1 overflow-y-auto px-[16px] pb-[8px]">
        {/* "সবাইকে মেসেজ পাঠান" is at the top of the Support page, above the list tabs (SupportHubTop). */}
        {!isLoading && isRequestsView && (
          <p className="px-[10px] pb-[4px] pt-[8px] text-[12px] font-medium leading-[1.45] text-muted">
            যারা প্রোভাইডার হতে ভেরিফিকেশন পাঠিয়েছেন। কারো নামে চাপুন, ডানে তার কাগজপত্র খুলবে; Approve করলে তিনি নতুন প্রোভাইডার হিসেবে লেভেল লিস্টে চলে যাবেন।
          </p>
        )}
        {!isLoading && !isRequestsView && (
          <p className="px-[10px] pb-[4px] pt-[8px] text-[13px] font-semibold text-muted">
            {isFiltered ? `Showing ${visibleMembers.length} of ${members.length} ${labels.plural}` : `Total: ${members.length} ${labels.plural}`}
          </p>
        )}
        {isLoading && <p className="p-[16px] text-center text-[14px] font-medium text-muted">Loading {labels.plural}...</p>}
        {!isLoading && visibleMembers.length === 0 && (
          <p className="p-[24px] text-center text-[14px] font-medium text-muted">{isRequestsView ? 'কোনো আবেদন অপেক্ষায় নেই।' : `No ${labels.plural} found.`}</p>
        )}
        {visibleMembers.map((member) => {
          const status = memberStatusLabel(member);
          const displayName = member.name || (member.username ? `@${member.username}` : member.mobileNumber ?? 'Unnamed');
          const isSelected = selected?.id === member.id;
          return (
            <button
              key={member.id}
              type="button"
              onClick={() => {
                select({ id: member.id, role, name: displayName, roleLabel: ROLE_LABELS[member.role] ?? 'Customer', photo: member.profilePhoto });
                // A waiting request: its documents (and Approve / Reject) open on the right.
                if (isRequestsView && canViewMemberDetails) openPanel(member.id, 'adminMember');
                onMemberOpened();
              }}
              className={`flex w-full cursor-pointer items-center gap-[12px] rounded-[12px] p-[10px] text-left mb-[4px] transition-colors ${isSelected ? 'bg-surface' : 'hover:bg-surface/60'}`}
            >
              <SupportAvatar name={displayName} photo={member.profilePhoto} />
              <span className="flex min-w-0 flex-1 flex-col gap-[2px]">
                <span className="flex items-center justify-between gap-[8px]">
                  <span className={`truncate text-[15px] tracking-[-0.3px] text-ink ${member.unreadCount > 0 ? 'font-bold' : 'font-semibold'}`}>{displayName}</span>
                  {/* Same place and style as an order's status (Complete, Pending...). */}
                  <span className={`shrink-0 text-[12px] font-semibold ${status.className}`}>{status.text}</span>
                </span>
                <span className="flex items-center justify-between gap-[8px]">
                  <span className="truncate text-[13px] font-medium text-muted">
                    {/* Support lock: who is handling this thread now (shown to the other staff). */}
                    {member.handler && member.handler.id !== user.id ? (
                      <span className="font-semibold text-[#b7791f]">{member.handler.name ?? 'একজন স্টাফ'} সাপোর্ট দিচ্ছেন</span>
                    ) : isRequestsView ? (
                      `${member.mobileNumber ?? ''} · ${waitedLabel(member.kycSubmittedAt)}`
                    ) : (
                      <MemberLastMessage member={member} />
                    )}
                  </span>
                  {member.unreadCount > 0 && (
                    <span className="btn-warm flex min-w-[20px] shrink-0 items-center justify-center rounded-full px-[6px] py-[1px] text-[12px] font-bold text-white">{member.unreadCount}</span>
                  )}
                </span>
              </span>
            </button>
          );
        })}
      </div>
    </>
  );
}

/**
 * A member row's last-message line. A call shows its own arrow, seen from Support's side: Support made it when the
 * caller is not the member (outgoing), the member's call is incoming, or missed when nobody from Support answered.
 */
function MemberLastMessage({ member }: { member: { id: string; mobileNumber?: string; lastMessage: { text: string; type?: SupportMessageType; createdAt: string } | null } }) {
  const call = member.lastMessage?.type === 'CALL' ? parseCallLog(member.lastMessage.text) : null;
  if (call) return <CallLogPreview log={call} isCaller={call.caller.userId !== member.id} wasIn={call.outcome === 'COMPLETED'} className="inline-flex max-w-full align-middle" />;
  return <>{supportMessagePreview(member.lastMessage) ?? member.mobileNumber ?? 'No messages yet'}</>;
}
