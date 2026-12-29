'use client';

import { useQuery } from '@tanstack/react-query';
import { supportChatService } from '@/services/support-chat.service';
import { useOrderPanelStore } from '@/store/useOrderPanelStore';
import { useSupportChatStore } from '@/store/useSupportChatStore';
import { SupportMemberRole } from '@/types/support-chat.types';
import { ChatEmptyHeader } from '../ChatEmptyHeader';
import { SwitchAccountState } from '../switch-account/SwitchAccountButton';
import { MemberVerifyTick } from '../MemberVerifyTick';
import { SupportAvatar } from './SupportAvatar';
import { SupportChatWindow } from './SupportChatWindow';
import { useStaffPermissions } from '@/hooks/useStaffPermissions';
import { useAuthStore } from '@/store/useAuthStore';
import { KycRequestChatCard } from './KycRequestChatCard';
import { Notification03Icon } from '@hugeicons/core-free-icons';
import { formatTaka } from '@/components/modals/place-order/format-taka';
import { useAdminDues, useDueReminder } from '../admin/dues/DuesSidebar';

interface AdminSupportCanvasProps {
  userId: string;
  role: SupportMemberRole;
  onBack: () => void;
  switchAccount?: SwitchAccountState;
}

/* Staff's main area on the Partners / Clients chat tabs: the chosen person's thread, or an empty canvas. */
export function AdminSupportCanvas({ userId, role, onBack, switchAccount }: AdminSupportCanvasProps) {
  const selected = useSupportChatStore((state) => state.selected);
  const openPanel = useOrderPanelStore((state) => state.open);
  const { canViewMemberDetails, canViewKyc, canReviewKyc, canManageDues } = useStaffPermissions();
  const viewerRole = useAuthStore((state) => state.user?.role);
  // Only a person of the tab's own role is shown, so switching tabs never keeps the other list's chat open.
  const member = selected && selected.role === role ? selected : null;

  // Opening is idempotent: it returns the existing shared thread, or starts it on first contact.
  const { data: thread } = useQuery({
    queryKey: ['support-thread', userId, member?.id],
    queryFn: () => supportChatService.openThreadForMember(member!.id),
    enabled: member !== null,
  });

  // A partner who owes the platform: "Due reminder" in the message box's + (owner, 2026-12-07), for staff with dues
  // access. It goes to their Support chat with the amount and pops up in their app, as from the dues list.
  const { data: dues } = useAdminDues(userId, role === 'PARTNER' && canManageDues);
  const remind = useDueReminder(userId);
  const dueRow = member ? dues?.partners.find((row) => row.userId === member.id) : undefined;
  const plusMenu = dueRow
    ? [
        {
          id: 'due-reminder',
          label: `Due reminder (${formatTaka(dueRow.dueAmount)})`,
          icon: Notification03Icon,
          isEnabled: !remind.isPending,
          onSelect: () => remind.mutate({ partnerIds: [dueRow.partnerId] }),
        },
      ]
    : undefined;

  if (!member) {
    return (
      <>
        <ChatEmptyHeader switchAccount={switchAccount} menuItems={[]} />
        <div className="flex flex-1 items-center justify-center bg-surface text-[14px] font-medium text-muted">
          Choose a {role.toLowerCase()} to start chatting.
        </div>
      </>
    );
  }

  return (
    <SupportChatWindow
      key={member.id}
      userId={userId}
      threadId={thread?.threadId ?? null}
      title={member.name}
      // Beside the name: black tick = number verified, blue = paid verification too.
      titleMark={<MemberVerifyTick isVerified={member.isVerified} isPayVerified={member.isPayVerified} isLoggedIn={member.isLoggedIn} />}
      subtitle={member.roleLabel}
      avatar={<SupportAvatar name={member.name} photo={member.photo} sizeClass="size-[36px]" isOnline={member.isOnline ?? false} />}
      // Their voice messages wear their own picture; mine wear mine.
      otherPhoto={member.photo}
      otherName={member.name}
      isViewerSupport
      // Admin and manager may take a thread from the staff member handling it.
      canTakeOver={viewerRole === 'ADMIN' || viewerRole === 'MANAGER'}
      plusMenu={plusMenu}
      onBack={onBack}
      onOpenProfile={canViewMemberDetails ? () => openPanel(member.id, 'adminMember') : undefined}
      emptyHint="No messages yet. Say hello!"
      // A partner's sent verification, reviewed right in the chat (the details panel has the same).
      footerCard={role === 'PARTNER' && canViewKyc ? <KycRequestChatCard staffId={userId} memberId={member.id} canReview={canReviewKyc} /> : undefined}
    />
  );
}
