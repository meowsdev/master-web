'use client';

import { useEffect, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useCall } from '@/hooks/useCall';
import { ordersService } from '@/services/orders.service';
import { Order } from '@/types/order.types';
import { isRunningOrder, runningOrdersChip, SupportCallGateDialog } from './SupportCallGateDialog';
import { supportChatService } from '@/services/support-chat.service';
import { useOrderPanelStore } from '@/store/useOrderPanelStore';
import { COMPANY_PROFILE_QUERY_KEY, companyProfileService } from '@/services/company-profile.service';
import { SupportChatWindow } from './SupportChatWindow';
import { SupportAvatar } from './SupportAvatar';
import { Skeleton } from '@/components/ui/Skeleton';
import { useSupportIdentity } from '@/lib/support-identity';
import { useT } from '@/lib/i18n';

/** Wide screens have room for the chat and the drawer side by side; on a phone the drawer would cover the chat. */
const isWideScreen = () => typeof window !== 'undefined' && window.matchMedia('(min-width: 768px)').matches;

/** The member's own orders, for the call question; kept briefly so a second press does not ask the server again. */
const memberOrdersQuery = (userId: string | null) => ({
  queryKey: ['support-call-running-orders', userId],
  queryFn: ordersService.getOrders,
  staleTime: 15_000,
});

/*
 * A partner's, specialist's or client's "Support" chat with the platform's staff. The thread is created the first
 * time they open it. Like a service's details, the company's profile opens in the right-hand drawer: on its own when
 * Support is opened (wide screens), and whenever the chat header is pressed. The header shows the company's logo,
 * name and tagline once an admin has set them (until then, or if they cannot be loaded, the plain "Support" header).
 */
export function MemberSupportCanvas({ userId, onBack, onRequireAuth, onOpenOrders }: {
  userId: string | null;
  onBack: () => void;
  onRequireAuth?: () => void;
  /** Opens the member's order list on the given chip, for "about my order? yes" in the call question. */
  onOpenOrders?: (chip: string) => void;
}) {
  const t = useT();
  const openPanel = useOrderPanelStore((state) => state.open);
  const closePanel = useOrderPanelStore((state) => state.close);
  // A visitor who is not logged in (userId null) has no thread yet; it is made once they log in.
  const { data: thread } = useQuery({
    queryKey: ['support-own-thread', userId],
    queryFn: supportChatService.openOwnThread,
    enabled: userId !== null,
  });
  const isGuest = userId === null;
  const threadId = thread?.threadId ?? null;

  // Calling Support with a running order first asks whether it is about the order (docs/calls.md). The member's own
  // orders (GET /orders answers each role with theirs) are fetched when Support opens, so the call button rarely waits.
  const { startCall } = useCall();
  const queryClient = useQueryClient();
  useEffect(() => {
    if (userId !== null) void queryClient.prefetchQuery(memberOrdersQuery(userId));
  }, [userId, queryClient]);
  const [runningOrders, setRunningOrders] = useState<Order[] | null>(null);
  const [isChecking, setIsChecking] = useState(false);
  const callSupportNow = () => {
    setRunningOrders(null);
    if (threadId) void startCall({ scope: 'SUPPORT', scopeId: threadId });
  };
  const handleCallSupport = async () => {
    if (!threadId || isChecking) return;
    let running: Order[] = [];
    setIsChecking(true);
    try {
      running = (await queryClient.fetchQuery(memberOrdersQuery(userId))).filter(isRunningOrder);
    } catch {
      // Orders could not be loaded: never block the call, it goes straight through as before.
    } finally {
      setIsChecking(false);
    }
    if (running.length > 0 && onOpenOrders) setRunningOrders(running);
    else callSupportNow();
  };
  // The login opens on the right, so the company drawer steps aside for it.
  const requireAuth = onRequireAuth
    ? () => {
        if (useOrderPanelStore.getState().kind === 'companyProfile') closePanel();
        onRequireAuth();
      }
    : undefined;
  const { data: company } = useQuery({
    queryKey: COMPANY_PROFILE_QUERY_KEY,
    queryFn: companyProfileService.get,
    staleTime: 5 * 60 * 1000,
    retry: 1,
  });

  // Opening Support opens the company drawer too; leaving Support closes it, so it never stays open over another chat.
  useEffect(() => {
    if (isWideScreen()) useOrderPanelStore.getState().open(null, 'companyProfile');
    return () => {
      if (useOrderPanelStore.getState().kind === 'companyProfile') useOrderPanelStore.getState().close();
    };
  }, []);

  /*
   * What the Support chat calls itself: only the picture, head and sub-head an admin sets in Settings > Support
   * (owner, 2026-12-18). The company profile is a separate identity and never stands in for it.
   */
  const support = useSupportIdentity(company);

  // The drawer itself is CompanyProfilePanel (app/page.tsx), shared with the guest's logo.
  return (
    <>
    <SupportChatWindow
      userId={userId ?? ''}
      onRequireAuth={isGuest ? requireAuth : undefined}
      threadId={threadId}
      onCallSupport={() => void handleCallSupport()}
      // The Support head, sub-head and picture; each is a skeleton until it has come from the server (no defaults).
      title={support.name || <Skeleton className="h-[14px] w-[120px] rounded-[4px]" />}
      subtitle={support.tagline || <Skeleton className="mt-[4px] h-[10px] w-[160px] rounded-[4px]" />}
      avatar={
        support.logoUrl ? (
          <SupportAvatar name={support.name || 'Support'} photo={support.logoUrl} sizeClass="size-[36px]" isLogo />
        ) : (
          <Skeleton className="size-[36px] shrink-0 rounded-full" />
        )
      }
      // Support's voice messages wear the Support picture an admin set; mine wear my own.
      otherPhoto={support.logoUrl}
      otherName={support.name}
      isViewerSupport={false}
      onBack={onBack}
      onOpenProfile={() => openPanel(null, 'companyProfile')}
      emptyHint={isGuest ? t('Log in to message us') : t('Send a message to start')}
    />
    {runningOrders && onOpenOrders && (
      <SupportCallGateDialog
        onYes={() => {
          setRunningOrders(null);
          onOpenOrders(runningOrdersChip(runningOrders));
        }}
        onNo={callSupportNow}
        onClose={() => setRunningOrders(null)}
      />
    )}
    </>
  );
}
