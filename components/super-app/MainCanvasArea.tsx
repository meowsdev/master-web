'use client';

import React, { useEffect, useRef } from 'react';
import { RailTab } from '@/types/super-app.types';
import { Service } from '@/types/service.types';
import { Order, OrderStatus } from '@/types/order.types';
import { User } from '@/types/auth.types';
import { ChatMessage, OrderCardData } from '@/types/super-app.types';
import { SIDE_PANEL_RESERVE_CLASS } from '@/components/modals/side-panel';
import { useSidePanelPresence } from '@/store/useSidePanelPresence';
import { CANVAS_OVERLAY_ROOT_ID } from './CanvasDialog';
import { PartnerOrderWorkspace } from './partner/PartnerOrderWorkspace';
import { ChatEmptyHeader } from './ChatEmptyHeader';
import { AdminCanvas } from './admin/AdminCanvas';
import { InboxCanvas } from './inbox/InboxCanvas';
import { MemberSupportCanvas } from './support/MemberSupportCanvas';
import { InfoPageCanvas } from './support/InfoPageCanvas';
import { useInfoPageStore } from '@/store/useInfoPageStore';
import { useHomeViewStore } from '@/store/useHomeViewStore';
import { usePartnerPageStore } from '@/store/usePartnerPageStore';
import { selectOpenOrderId, useOrderHistoryStore } from '@/store/useOrderHistoryStore';
import { useAdminCatalogStore } from '@/store/useAdminCatalogStore';
import { GuestWelcome } from './GuestWelcome';
import { SpecialistCanvas } from './specialist/SpecialistCanvas';
import { ClientOrdersCanvas } from './order-history/ClientOrdersCanvas';
import { ClientChatCanvas } from './ClientChatCanvas';
import { SwitchAccountState } from './switch-account/SwitchAccountButton';
import { WelcomeScreen } from './WelcomeScreen';
import { PartnerPageView } from '@/components/partner-page/PartnerPageView';
import { PartnerPageCanvas } from '@/components/partner-page/PartnerPageCanvas';
import type { PartnerPage } from '@/services/partner-page.service';
import { isStaffRole } from '@/lib/roles';
import { useCatalogPanelStore } from '@/store/useCatalogPanelStore';

interface MainCanvasAreaProps {
  activeRailTab: RailTab;
  /** The Inbox thread picked in the list beside this. */
  inboxThreadId?: string | null;
  /** A right-hand panel is open: the chat leaves room for it. */
  isSidePanelOpen: boolean;
  mobileView: 'LIST' | 'CHAT';
  setMobileView: (view: 'LIST' | 'CHAT') => void;
  // Partner states
  isPartner: boolean;
  activePartnerOrder: Order | null;
  handleUpdateStatus: (status: OrderStatus) => Promise<void>;
  isUpdatingStatus: boolean;
  // Client states
  activeService: Service | null;
  activeServiceId: string | null;
  setActiveServiceId: (id: string | null) => void;
  activeOrder: OrderCardData | null;
  activeOrderMessageId: string | null;
  currentMessages: ChatMessage[];
  handleOpenBooking: () => void;
  handleStartCall: (type: 'voice' | 'video') => void;
  handleClearChat: (serviceId: string) => void;
  setIsServiceDetailsOpen: (open: boolean) => void;
  handleCompleteOrder: (msgId: string, orderId: string, realId?: string) => Promise<void> | void;
  isAuthenticated: boolean;
  handleOpenAuth: (mode?: 'LOGIN' | 'REGISTER') => void;
  openOrders: () => void;
  onStartNewOrder: () => void;
  /** The open order tab (null = General Chat) and how to change it. */
  selectedOrderId: string | null;
  onSelectOrderTab: (orderId: string | null) => void;
  /** Switch Account: client ⇄ partner, or "become a partner?" (clients and partners only). */
  switchAccount: SwitchAccountState;
  /** A specialist's Switch Account dropdown (null for everyone else). */
  handleLogout: () => void;
  isDarkMode: boolean;
  user: User | null;
  activeRole: string | null;
  /** Support's call question: "about my order? yes" opens the order list on this chip. */
  onOpenSupportOrders?: (chip: string) => void;
  /**
   * A partner's share link was opened (`app/p/[username]`). The app is exactly itself -- same rail, same
   * list with its filters, same drawers -- and this profile stands where the welcome screen would, until
   * the visitor picks a service and gets that service's chat like anybody else.
   */
  publicPartner?: PartnerPage;
}

export function MainCanvasArea({
  activeRailTab,
  inboxThreadId = null,
  isSidePanelOpen,
  mobileView,
  setMobileView,
  isPartner,
  activePartnerOrder,
  handleUpdateStatus,
  isUpdatingStatus,
  activeService,
  activeServiceId,
  setActiveServiceId,
  activeOrder,
  activeOrderMessageId,
  currentMessages,
  handleOpenBooking,
  handleStartCall,
  handleClearChat,
  handleCompleteOrder,
  isAuthenticated,
  handleOpenAuth,
  openOrders,
  onStartNewOrder,
  selectedOrderId,
  onSelectOrderTab,
  switchAccount,
  handleLogout,
  isDarkMode,
  user,
  activeRole,
  onOpenSupportOrders,
  publicPartner,
}: MainCanvasAreaProps) {
  // Any right-hand panel (not only the ones the page tracks) makes the middle shrink beside it, so nothing hides under it.
  const isAnyPanelOnScreen = useSidePanelPresence((state) => state.openCount > 0);
  const isPanelBeside = isSidePanelOpen || isAnyPanelOnScreen;
  // An information page opened from Company Info's tabs (owner, 2026-12-08) takes the middle area until it is closed or
  // another tab / chat / order is chosen.
  const infoPageKey = useInfoPageStore((state) => state.openKey);
  const closeInfoPage = useInfoPageStore((state) => state.close);
  // On phones it shows at once (the list steps aside); only when a page opens, so ← can still go back to the list.
  const setMobileViewRef = useRef(setMobileView);
  useEffect(() => {
    setMobileViewRef.current = setMobileView;
  }, [setMobileView]);
  useEffect(() => {
    if (infoPageKey) setMobileViewRef.current('CHAT');
  }, [infoPageKey]);
  useEffect(() => {
    useInfoPageStore.getState().close();
  }, [activeRailTab, activeServiceId, selectedOrderId, activePartnerOrder?.id]);

  /*
   * Home (the logo, every role): the welcome landing takes the middle area, the same one a visitor sees — the banner
   * slider and the company's pages. It steps aside the moment anything else is chosen: a tab, a service, an order,
   * a staff or specialist job, or a main service in the admin catalog.
   */
  const isHomeOpen = useHomeViewStore((state) => state.isOpen);
  const openJobId = useOrderHistoryStore(selectOpenOrderId(user?.id));
  const adminMainServiceId = useAdminCatalogStore((state) => state.mainServiceId);
  useEffect(() => {
    if (isHomeOpen) setMobileViewRef.current('CHAT');
  }, [isHomeOpen]);
  useEffect(() => {
    useHomeViewStore.getState().close();
  }, [activeRailTab, activeServiceId, selectedOrderId, activePartnerOrder?.id, openJobId, adminMainServiceId]);
  // Opens the step-by-step landing showcase from the Company Info logo for both guests and signed-in users.
  const showHome = isHomeOpen && !infoPageKey;
  /*
   * A partner's page, opened from their card in the Partners list or their row in the Inbox (owner,
   * 2027-01-01). It takes the middle until it is closed or anything else is chosen -- a tab, a service, an
   * order, a thread -- exactly as an information page does.
   */
  const partnerPageUserId = usePartnerPageStore((state) => state.userId);
  useEffect(() => {
    if (partnerPageUserId) setMobileViewRef.current('CHAT');
  }, [partnerPageUserId]);
  useEffect(() => {
    usePartnerPageStore.getState().close();
  }, [activeRailTab, activeServiceId, selectedOrderId, inboxThreadId, activePartnerOrder?.id]);
  const showPartnerPage = Boolean(partnerPageUserId) && !infoPageKey && !showHome;
  return (
    <main
      className={`${
        mobileView === 'CHAT'
          ? 'flex'
          : // Phones on the list: hidden, except while a panel mounted here (an admin's banner, withdrawal, member, +
            // order...) is open; it then stays on screen, out of the list's way, behind the full-width panel.
            isPanelBeside
            ? 'flex max-md:absolute max-md:inset-0'
            : 'hidden md:flex'
      } flex-col flex-1 min-h-0 md:h-full relative min-w-0 transition-[padding] duration-200 ${
        // A panel opened from here (order details, a partner's job forms, admin panels) belongs above the list and
        // the phone's bottom bar (z-20): on a tablet it is wider than the room beside the list, and under either its
        // left side (labels, fields) or its bottom buttons would be cut off.
        isPanelBeside ? `z-[25] ${SIDE_PANEL_RESERVE_CLASS}` : 'z-0'
      }`}
    >
      {/* Dialogs of the middle area (call, coming soon) open here, so they cover only the middle, never the lists or the panel. */}
      <div id={CANVAS_OVERLAY_ROOT_ID} className={`pointer-events-none absolute inset-y-0 left-0 z-40 ${isPanelBeside ? 'right-0 min-[1400px]:right-[570px]' : 'right-0'}`} />
      {infoPageKey && <InfoPageCanvas pageKey={infoPageKey} onClose={closeInfoPage} onBack={() => setMobileView('LIST')} />}
      {/* Home: the welcome landing, without Join Now when signed in. */}
      {showHome && (
        <GuestWelcome
          onOpenAuth={isAuthenticated ? undefined : handleOpenAuth}
          onBack={() => {
            useHomeViewStore.getState().close();
            setMobileView('LIST');
          }}
        />
      )}
      {/* A partner's page: whose work this is and the way to order it, in the middle like an information page. */}
      {showPartnerPage && partnerPageUserId && (
        <PartnerPageCanvas
          key={partnerPageUserId}
          userId={partnerPageUserId}
          onClose={() => usePartnerPageStore.getState().close()}
          onBack={() => {
            usePartnerPageStore.getState().close();
            setMobileView('LIST');
          }}
        />
      )}
      {/* The chat underneath stays mounted (hidden) while a page or home is open: its draft and place are kept, and the
          Support chat leaving would close the Company Info drawer. `contents`: no box of its own when shown. */}
      <div className={infoPageKey || showHome || showPartnerPage ? 'hidden' : 'contents'}>
      {activeRailTab === 'INBOX' && user ? (
        /* 0. The Inbox (owner, 2026-12-31): the client-partner thread picked in the list. Before the
           role branches below, because every role reaches the Inbox from the same rail icon. */
        <InboxCanvas
          conversationId={inboxThreadId}
          viewerId={user.id}
          isStaff={isStaffRole(activeRole)}
          onBack={() => setMobileView('LIST')}
        />
      ) : activeRailTab === 'SUPPORT' && (!user || activeRole === 'CLIENT' || activeRole === 'PARTNER' || activeRole === 'SPECIALIST') ? (
        /* 1a. Partner/client: direct chat with the platform's support staff. A visitor who is not logged in sees
           the company info and logs in (number + OTP, on the right) when they tap the message box. */
        <MemberSupportCanvas
          userId={user?.id ?? null}
          onBack={() => setMobileView('LIST')}
          onRequireAuth={user ? undefined : () => handleOpenAuth('LOGIN')}
          onOpenOrders={user ? onOpenSupportOrders : undefined}
        />
      ) : activeRole === 'SPECIALIST' && user ? (
        /* 1c. Specialist: the job they opened and nothing else */
        <SpecialistCanvas userId={user.id} onBack={() => setMobileView('LIST')} onStartCall={handleStartCall} switchAccount={switchAccount} />
      ) : isStaffRole(activeRole) && user ? (
        /* 1b. Staff: one order's full picture and chat, or the empty landing canvas; tabs by permission */
        <AdminCanvas userId={user.id} activeRailTab={activeRailTab} onBack={() => setMobileView('LIST')} />
      ) : isPartner && activePartnerOrder && user ? (
        /* 2. Partner Order Workspace: full order info + live chat with the client */
        <PartnerOrderWorkspace
          order={activePartnerOrder}
          userId={user.id}
          onBack={() => setMobileView('LIST')}
          onUpdateStatus={handleUpdateStatus}
          isUpdatingStatus={isUpdatingStatus}
          onStartCall={handleStartCall}
        />
      ) : isPartner ? (
        /* 2a. Partner landing: nothing open yet, just the header with Switch Account */
        <>
          <ChatEmptyHeader switchAccount={switchAccount} menuItems={[]} />
          <div className="flex-1 bg-surface" />
        </>
      ) : activeRailTab === 'ORDERS' && !isPartner && user ? (
        /* 3a. Client Orders view: one order's full chat history */
        <ClientOrdersCanvas userId={user.id} onBackMobile={() => setMobileView('LIST')} />
      ) : !isPartner && activeService && activeServiceId ? (
        /* 3. Client Service Chat Canvas */
        <ClientChatCanvas
          activeService={activeService}
          activeServiceId={activeServiceId}
          activeOrder={activeOrder}
          activeOrderMessageId={activeOrderMessageId}
          onBackMobile={() => setMobileView('LIST')}
          onBackToWelcome={() => setActiveServiceId(null)}
          onOpenBooking={handleOpenBooking}
          onClearChat={handleClearChat}
          // The header opens the same drawer as choosing the service in the list (Overview, FAQ, How to Order, Review, Details).
          // A chat built from an older single service opens its main service (its categoryId).
          onOpenDetails={() => useCatalogPanelStore.getState().openMainService(activeService.isMainService ? activeService.id : activeService.categoryId)}
          onCompleteOrder={async (msgId, oId) => {
            // Find the real UUID if available in the messages
            const msg = currentMessages.find((m) => m.id === msgId);
            const realId = msg?.orderCard?.id || (oId.length > 20 ? oId : undefined);
            const displayOrderId = msg?.orderCard?.orderId || oId;
            await handleCompleteOrder(msgId, displayOrderId, realId);
          }}
          isAuthenticated={isAuthenticated}
          isDarkMode={isDarkMode}
          userId={user?.id}
          selectedOrderId={selectedOrderId}
          onSelectOrderTab={onSelectOrderTab}
          onRequireAuth={() => handleOpenAuth('LOGIN')}
        />
      ) : publicPartner ? (
        /* 4a. A partner's share link: their profile where the welcome screen would be (owner, 2027-01-01). */
        <PartnerPageView profile={publicPartner} openCompanyInfo />
      ) : (
        /* 4. WhatsApp Web Default Welcome Screen */
        <WelcomeScreen
          isAuthenticated={isAuthenticated}
          user={user}
          activeRole={activeRole}
          onOpenAuth={handleOpenAuth}
          onOpenSettings={() => switchAccount.start()}
          switchAccount={switchAccount}
          onOpenOrders={openOrders}
          onStartNewOrder={onStartNewOrder}
          onLogout={handleLogout}
          isDarkMode={isDarkMode}
        />
      )}
      </div>
    </main>
  );
}
