'use client';

import { ReactNode, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useSupportDirectory } from '@/hooks/useSupportChat';
import { partnerKycService } from '@/services/partner-kyc.service';
import { DuesListBody, useAdminDues } from '../admin/dues/DuesSidebar';
import { formatTaka } from '@/components/modals/place-order/format-taka';
import { useLevelPartners } from '@/hooks/usePartnerLevelAdmin';
import { useStaffPermissions } from '@/hooks/useStaffPermissions';
import { useOrderPanelStore } from '@/store/useOrderPanelStore';
import { useSupportChatStore } from '@/store/useSupportChatStore';
import { User } from '@/types/auth.types';
import { SupportMemberRole, SupportMessageType } from '@/types/support-chat.types';
import { ClientSidebarTop } from '../ClientSidebarTop';
import { StaffSidebarHeader } from '../admin/AdminProfileHeader';
import { MemberVerifyTick } from '../MemberVerifyTick';
import { MemberKindMark, MemberKindMarks } from '../MemberKindMark';
import { PermanentTag } from '../PermanentTag';
import { SupportAvatar } from './SupportAvatar';
import { formatNumber } from '../partner/earnings/earnings-format';
import { partnerBalanceLabel } from '../admin/dues/partner-balance';
import { DUE_FILTER, KindFilterValue, KYC_REQUEST_FILTER, LEVEL_FILTERS, ORDER_BLOCKED_FILTER, matchesKind, matchesMemberFilter, MEMBER_STATUS_FILTERS, memberStatusLabel, PARTNER_STATUS_FILTERS, PRESENCE_FILTERS } from './member-status';
import { supportMessagePreview } from '@/lib/support-message';
import { parseCallLog } from '@/lib/call/call-log';
import { CallLogPreview } from '@/components/call/CallLogPreview';
import { phoneSearchTerm, usePhoneTabJump } from './usePhoneTabJump';
import { EMPTY_LOCATION_FILTER, isLocationFilterSet, matchesLocation, SupportLocationFilter } from './SupportLocationFilter';
import { roleLabelsFor } from '@/lib/role-labels';
import { SidebarEmpty, SidebarLoading, SidebarScroll } from '../SidebarList';
import { useRequestedListChip } from '@/store/useListChipRequest';

const LEVEL_KEYS = Object.keys(LEVEL_FILTERS) as Array<keyof typeof LEVEL_FILTERS>;

interface SupportDirectorySidebarProps {
  user: User;
  role: SupportMemberRole;
  onMemberOpened: () => void;
  onOpenAuth: () => void;
  /** Under the header, above the search: the Support page's broadcast button and list tabs. */
  topSlot?: ReactNode;
  /** The Support page keeps the search across its tabs; left out, the list keeps its own. */
  searchQuery?: string;
  onSearchChange?: (value: string) => void;
  /** The Support page: a phone number found only in another list moves the page to that list's tab. */
  onSwitchRole?: (role: SupportMemberRole) => void;
}

/** "today", "1 day", "5 days": how long a verification has waited. */
const waitedLabel = (submittedAt: string | null | undefined) => {
  if (!submittedAt) return 'Waiting';
  const days = Math.floor((Date.now() - new Date(submittedAt).getTime()) / (24 * 60 * 60 * 1000));
  return days < 1 ? 'Applied today' : `Waiting for ${formatNumber(days)} days`;
};

const LABELS: Record<SupportMemberRole, { plural: string; placeholder: string }> = {
  PARTNER: { plural: 'partners', placeholder: 'Search partners...' },
  SPECIALIST: { plural: 'specialists', placeholder: 'Search specialists...' },
  CLIENT: { plural: 'clients', placeholder: 'Search clients...' },
};

const ROLE_LABELS = roleLabelsFor('PARTNER', 'SPECIALIST', 'CLIENT');

/* Staff's left list: every partner or client, people you already talk to first, with an unread badge. */
export function SupportDirectorySidebar({ user, role, onMemberOpened, onOpenAuth, topSlot, searchQuery: sharedSearch, onSearchChange, onSwitchRole }: SupportDirectorySidebarProps) {
  const [ownSearch, setOwnSearch] = useState('');
  const searchQuery = sharedSearch ?? ownSearch;
  const setSearchQuery = onSearchChange ?? setOwnSearch;
  const [activeFilterChip, setActiveFilterChip] = useState('All');
  // The bell's "New verification request" line opens this list straight on the Verification request chip.
  useRequestedListChip('MEMBERS', setActiveFilterChip);
  /*
   * Place filter (owner, 2026-12-07): division → district → upazila beside the search icon. Partners by their work areas,
   * clients and specialists by where they live. Works together with the chips and the search.
   */
  const [location, setLocation] = useState(EMPTY_LOCATION_FILTER);
  /*
   * Home & Field or Digital (owner, 2026-12-29): a dropdown in the same row, where Division used to be, because it
   * asks the same kind of question as the place does -- which of these people am I looking for. Partners by their
   * own kind, specialists by the work they ticked; clients have no kind, so their list does not ask.
   */
  const [kind, setKind] = useState<KindFilterValue>('ALL');
  // A phone number is searched as its digits, so spaces, dashes or +88 still find the saved number.
  const { data: serverMembers = [], isLoading } = useSupportDirectory(user.id, role, phoneSearchTerm(searchQuery) ?? searchQuery);
  // Only this list's own people: partners (and clients who asked to become one) in the partners list, and so on.
  // An older server's search could return anyone with the number; they belong to another tab.
  const members = serverMembers.filter((member) => (role === 'PARTNER' ? member.role === 'PARTNER' || member.kycStatus === 'REQUEST' : member.role === role));
  usePhoneTabJump({ userId: user.id, role, searchQuery, currentCount: members.length, isCurrentLoading: isLoading, onJump: onSwitchRole });
  const selected = useSupportChatStore((state) => state.selected);
  const select = useSupportChatStore((state) => state.select);
  const labels = LABELS[role];
  const openPanel = useOrderPanelStore((state) => state.open);
  const { canAddMembers, canManageSpecialists, canViewMemberDetails, canViewKyc, canManageDues, canViewLevels } = useStaffPermissions();
  /*
   * Partners' level chips (owner, 2026-12-07): New seller, Level 1, Level 2, Top rated, each with how many are in it, for
   * staff who may see levels. The levels come from the server as saved (they are not edited from the app).
   */
  const hasLevelChips = role === 'PARTNER' && canViewLevels;
  const { data: levelRows } = useLevelPartners(user.id, hasLevelChips);
  const levelByUserId = new Map((levelRows ?? []).map((row) => [row.userId, row.level]));
  const activeLevel = hasLevelChips ? LEVEL_KEYS.find((level) => LEVEL_FILTERS[level] === activeFilterChip) : undefined;
  /*
   * Partners' last chips (owner, 2026-12-07: the rail's Dues tab moved here), for staff with dues access:
   * - "Orders blocked": partners whose wallet went below zero, so the system stopped sending them new orders (not the
   *   same as "Blocked", which is an account an admin blocked).
   * - "Due": everyone who owes the platform, largest first, the total and a reminder to all on top. Each card shows the
   *   amount; a card opens that partner's chat (and details), where the + sends a due reminder.
   */
  const hasDueChip = role === 'PARTNER' && canManageDues;
  const isDueView = hasDueChip && activeFilterChip === DUE_FILTER;
  const isOrderBlockedView = hasDueChip && activeFilterChip === ORDER_BLOCKED_FILTER;
  const { data: dues } = useAdminDues(user.id, hasDueChip);
  const dueByUserId = new Map((dues?.partners ?? []).map((row) => [row.userId, row]));
  const blockedCount = (dues?.partners ?? []).filter((row) => row.isBlocked).length;
  /*
   * Partners' "Verification request" chip is where waiting applications are handled (owner, 2026-12-07: the separate
   * "Waiting" view was merged into it): oldest first, how long each has waited, a short how-to, and a row opens the
   * documents on the right to Approve / Reject.
   */
  const isRequestsView = role === 'PARTNER' && activeFilterChip === KYC_REQUEST_FILTER;
  // The server's count: the same query (and number) as the rail's badge. The loaded list's own count until it comes.
  const { data: serverRequestCount } = useQuery({
    queryKey: ['kyc-request-count', user.id],
    queryFn: partnerKycService.countRequests,
    enabled: role === 'PARTNER' && canViewKyc,
    refetchInterval: 30000,
  });
  // Everyone this list holds once the place filter has had its say: what the chips then cut down, and what their
  // own counts are taken from, so a chip's number is the number of rows tapping it leaves.
  const inPlace = members.filter((member) => matchesLocation(member, location) && matchesKind(member, kind));
  const visibleMembers = inPlace
    .filter((member) =>
      isDueView
        ? dueByUserId.has(member.id)
        : isOrderBlockedView
          ? Boolean(dueByUserId.get(member.id)?.isBlocked)
          : activeLevel
            ? levelByUserId.get(member.id) === activeLevel
            : matchesMemberFilter(member, activeFilterChip),
    )
    // Requests: the oldest waiting first, so nobody is left behind. Dues: the largest first.
    .sort((a, b) =>
      isRequestsView
        ? (a.kycSubmittedAt ?? '').localeCompare(b.kycSubmittedAt ?? '')
        : isDueView || isOrderBlockedView
          ? (dueByUserId.get(b.id)?.dueAmount ?? 0) - (dueByUserId.get(a.id)?.dueAmount ?? 0)
          : 0,
    );
  /*
   * Who is reachable and who proved their number, on every list (owner, 2026-12-19). They come after the account
   * states, because staff look for trouble first and for a way to reach someone second.
   */
  const hasKinds = role === 'PARTNER' || role === 'SPECIALIST';
  const filterNames =
    role === 'PARTNER'
      ? [...PARTNER_STATUS_FILTERS, ...PRESENCE_FILTERS, ...(hasLevelChips ? LEVEL_KEYS.map((level) => LEVEL_FILTERS[level]) : []), ...(hasDueChip ? [ORDER_BLOCKED_FILTER, DUE_FILTER] : [])]
      : [...MEMBER_STATUS_FILTERS, ...PRESENCE_FILTERS];
  const presenceCounts: Record<string, number> = {};
  for (const chip of PRESENCE_FILTERS)
    presenceCounts[chip] = inPlace.filter((member) => matchesMemberFilter(member, chip)).length;
  // How many partners each level chip holds (once the levels have loaded).
  const levelCounts: Record<string, number> = {};
  if (hasLevelChips && levelRows) for (const level of LEVEL_KEYS) levelCounts[LEVEL_FILTERS[level]] = levelRows.filter((row) => row.level === level).length;
  const requestCount = role === 'PARTNER' ? serverRequestCount ?? members.filter((member) => member.kycStatus === 'REQUEST').length : 0;
  const isFiltered = searchQuery.trim() !== '' || activeFilterChip !== 'All' || isLocationFilterSet(location) || kind !== 'ALL';

  return (
    <>
      <ClientSidebarTop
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
        chipCounts={{ ...presenceCounts, ...(role === 'PARTNER' ? { [KYC_REQUEST_FILTER]: requestCount, ...levelCounts, ...(hasDueChip && dues ? { [ORDER_BLOCKED_FILTER]: blockedCount, [DUE_FILTER]: dues.count } : {}) } : {}) }}
        isSearchCollapsed={false}
        searchPlaceholder={labels.placeholder}
        searchToolbar={<SupportLocationFilter value={location} onChange={setLocation} kind={hasKinds ? kind : undefined} onKindChange={hasKinds ? setKind : undefined} />}
        topSlot={topSlot}
        profileSlot={
          // Adds one person of this kind. Only an admin may add a specialist.
          <StaffSidebarHeader user={user} action={(role === 'SPECIALIST' ? canManageSpecialists : canAddMembers) ? { label: `Add ${role.toLowerCase()}`, onClick: () => openPanel(role, 'adminAddMember') } : undefined} />
        }
      />

      <SidebarScroll>
        {/* Due: the total owed and a reminder to everyone listed, above the partners' own cards. */}
        {isDueView && <DuesListBody userId={user.id} searchQuery={searchQuery} summaryOnly />}
        {!isLoading && isRequestsView && (
          <p className="px-[10px] pb-[4px] pt-[8px] text-[12px] font-medium leading-[1.45] text-muted">
            People who sent verification to become a partner. Tap a name and their papers open on the right; approving makes them a partner.
          </p>
        )}
        {!isLoading && !isRequestsView && !isDueView && (
          <p className="px-[10px] pb-[4px] pt-[8px] text-[13px] font-semibold text-muted">
            {isFiltered ? `Showing ${visibleMembers.length} of ${members.length} ${labels.plural}` : `Total: ${members.length} ${labels.plural}`}
          </p>
        )}
        {isLoading && <SidebarLoading>Loading {labels.plural}...</SidebarLoading>}
        {!isLoading && visibleMembers.length === 0 && (
          <SidebarEmpty>{isRequestsView ? 'No application is waiting.' : isDueView ? 'No partner owes anything.' : isOrderBlockedView ? 'Nobody has orders blocked.' : `No ${labels.plural} found.`}</SidebarEmpty>
        )}
        {visibleMembers.map((member) => {
          const due = isDueView || isOrderBlockedView ? dueByUserId.get(member.id) : undefined;
          // Due lists: the amount owed sits where the status usually is.
          const status = due ? { text: `Due ${formatTaka(due.dueAmount)}`, className: 'text-[#d64545]' } : memberStatusLabel(member);
          /*
           * Partners only, and only for staff who may handle dues (owner, 2026-12-17): what this partner's wallet
           * holds, under their status. The due lists already say it where the status is, so it is not repeated there.
           */
          const balance = !due && hasDueChip && member.walletBalance !== undefined ? partnerBalanceLabel(member.walletBalance) : null;
          const displayName = member.name || (member.username ? `@${member.username}` : member.mobileNumber ?? 'Unnamed');
          const isSelected = selected?.id === member.id;
          return (
            <button
              key={member.id}
              type="button"
              onClick={() => {
                select({
                  id: member.id,
                  role,
                  name: displayName,
                  roleLabel: ROLE_LABELS[member.role] ?? 'Client',
                  photo: member.profilePhoto,
                  isVerified: member.isVerified,
                  isPayVerified: member.isPayVerified,
                  isLoggedIn: member.isLoggedIn,
                  isOnline: member.isOnline,
                });
                /*
                 * Their details open on the right with the chat (owner, 2026-12-29): staff asked for one tap, not
                 * two, and the panel used to keep showing whoever was opened last. A waiting request shows its
                 * documents (Approve / Reject) in the same panel, a partner who owes their wallet and orders.
                 */
                if (canViewMemberDetails) openPanel(member.id, 'adminMember');
                onMemberOpened();
              }}
              className={`flex w-full cursor-pointer items-center gap-[12px] rounded-[12px] p-[10px] text-left mb-[4px] transition-colors ${isSelected ? 'bg-surface' : 'hover:bg-surface/60'}`}
            >
              <SupportAvatar name={displayName} photo={member.profilePhoto} isOnline={member.isOnline ?? false} />
              <span className="flex min-w-0 flex-1 flex-col gap-[2px]">
                <span className="flex items-center justify-between gap-[8px]">
                  <span className="flex min-w-0 items-center gap-[6px]">
                    <span className={`truncate text-[15px] tracking-[-0.3px] text-ink ${member.unreadCount > 0 ? 'font-bold' : 'font-semibold'}`}>{displayName}</span>
                    {/* Right of the name: black tick = number verified by OTP, blue = paid verification too. */}
                    <MemberVerifyTick isVerified={member.isVerified} isPayVerified={member.isPayVerified} isLoggedIn={member.isLoggedIn} />
                    {/* And right of the tick: a laptop for Digital, a hammer for Home & Field. */}
                    <MemberKindMark kind={member.kind} />
                    <MemberKindMarks kinds={member.kinds} />
                    {member.isCompanyEmployee && <PermanentTag small />}
                  </span>
                  {/* Same place and style as an order's status (Complete, Pending...). */}
                  <span className={`shrink-0 text-[12px] font-semibold ${status.className}`}>{status.text}</span>
                </span>
                <span className="flex items-center justify-between gap-[8px]">
                  <span className="truncate text-[13px] font-medium text-muted">
                    {/* Support lock: who is handling this thread now (shown to the other staff). */}
                    {member.handler && member.handler.id !== user.id ? (
                      <span className="font-semibold text-[#b7791f]">{member.handler.name ?? 'A staff member'} is handling support</span>
                    ) : due ? (
                      `${member.mobileNumber ?? ''}${due.isBlocked ? ' · orders blocked' : ''}`
                    ) : isRequestsView ? (
                      `${member.mobileNumber ?? ''} · ${waitedLabel(member.kycSubmittedAt)}`
                    ) : (
                      <MemberLastMessage member={member} />
                    )}
                  </span>
                  <span className="flex shrink-0 items-center gap-[8px]">
                    {balance && <span className={`text-[12px] font-semibold ${balance.className}`}>{balance.text}</span>}
                    {member.unreadCount > 0 && (
                      <span className="btn-warm flex min-w-[20px] items-center justify-center rounded-full px-[6px] py-[1px] text-[12px] font-bold text-white">{member.unreadCount}</span>
                    )}
                  </span>
                </span>
              </span>
            </button>
          );
        })}
      </SidebarScroll>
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
