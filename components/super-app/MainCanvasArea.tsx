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
import { ProviderOrderWorkspace } from './provider/ProviderOrderWorkspace';
import { ChatEmptyHeader } from './ChatEmptyHeader';
import { AdminCanvas } from './admin/AdminCanvas';
import { MemberSupportCanvas } from './support/MemberSupportCanvas';
import { InfoPageCanvas } from './support/InfoPageCanvas';
import { useInfoPageStore } from '@/store/useInfoPageStore';
import { useHomeViewStore } from '@/store/useHomeViewStore';
import { selectOpenOrderId, useOrderHistoryStore } from '@/store/useOrderHistoryStore';
import { useAdminCatalogStore } from '@/store/useAdminCatalogStore';
import { GuestWelcome } from './GuestWelcome';
import { TechnicianCanvas } from './technician/TechnicianCanvas';
import { SwitchOption } from './switch-account/useSwitchAccount';
import { CustomerOrdersCanvas } from './order-history/CustomerOrdersCanvas';
import { CustomerChatCanvas } from './CustomerChatCanvas';
import { WelcomeScreen } from './WelcomeScreen';
import { isStaffRole } from '@/lib/roles';
import { useCatalogPanelStore } from '@/store/useCatalogPanelStore';

interface MainCanvasAreaProps {
  activeRailTab: RailTab;
  /** A right-hand panel is open: the chat leaves room for it. */
  isSidePanelOpen: boolean;
  mobileView: 'LIST' | 'CHAT';
  setMobileView: (view: 'LIST' | 'CHAT') => void;
  // Provider states
  isProvider: boolean;
  activeProviderOrder: Order | null;
  handleUpdateStatus: (status: OrderStatus) => Promise<void>;
  isUpdatingStatus: boolean;
  // Customer states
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
  /** Switch Account: customer ⇄ provider, or "become a provider?" (customers and providers only). */
  onSwitchAccount: () => void;
  /** A technician's Switch Account dropdown (null for everyone else). */
  switchOptions?: SwitchOption[] | null;
  onChooseSwitch?: (option: SwitchOption) => void;
  handleLogout: () => void;
  isDarkMode: boolean;
  user: User | null;
  activeRole: string | null;
  /** Support's call question: "about my order? yes" opens the order list on this chip. */
  onOpenSupportOrders?: (chip: string) => void;
}

export function MainCanvasArea({
  activeRailTab,
  isSidePanelOpen,
  mobileView,
  setMobileView,
  isProvider,
  activeProviderOrder,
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
  onSwitchAccount,
  switchOptions,
  onChooseSwitch,
  handleLogout,
  isDarkMode,
  user,
  activeRole,
  onOpenSupportOrders,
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
  }, [activeRailTab, activeServiceId, selectedOrderId, activeProviderOrder?.id]);

  /*
   * Home (the logo, every role): the welcome landing takes the middle area, the same one a visitor sees — the banner
   * slider and the company's pages. It steps aside the moment anything else is chosen: a tab, a service, an order,
   * a staff or technician job, or a main service in the admin catalog.
   */
  const isHomeOpen = useHomeViewStore((state) => state.isOpen);
  const openJobId = useOrderHistoryStore(selectOpenOrderId(user?.id));
  const adminMainServiceId = useAdminCatalogStore((state) => state.mainServiceId);
  useEffect(() => {
    useHomeViewStore.getState().close();
  }, [activeRailTab, activeServiceId, selectedOrderId, activeProviderOrder?.id, openJobId, adminMainServiceId]);
  // A visitor already lands on it with nothing open, so this is for a signed-in person.
  const showHome = isHomeOpen && isAuthenticated && !infoPageKey;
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
        // A panel opened from here (order details, a provider's job forms, admin panels) belongs above the list and
        // the phone's bottom bar (z-20): on a tablet it is wider than the room beside the list, and under either its
        // left side (labels, fields) or its bottom buttons would be cut off.
        isPanelBeside ? `z-[25] ${SIDE_PANEL_RESERVE_CLASS}` : 'z-0'
      }`}
    >
      {/* Dialogs of the middle area (call, coming soon) open here, so they cover only the middle, never the lists or the panel. */}
      <div id={CANVAS_OVERLAY_ROOT_ID} className={`pointer-events-none absolute inset-y-0 left-0 z-40 ${isPanelBeside ? 'right-0 min-[1400px]:right-[570px]' : 'right-0'}`} />
      {infoPageKey && <InfoPageCanvas pageKey={infoPageKey} onClose={closeInfoPage} onBack={() => setMobileView('LIST')} />}
      {/* Home: the welcome landing, without Join Now (this person is signed in). */}
      {showHome && <GuestWelcome />}
      {/* The chat underneath stays mounted (hidden) while a page or home is open: its draft and place are kept, and the
          Support chat leaving would close the Company Info drawer. `contents`: no box of its own when shown. */}
      <div className={infoPageKey || showHome ? 'hidden' : 'contents'}>
      {activeRailTab === 'SUPPORT' && (!user || activeRole === 'CUSTOMER' || activeRole === 'PROVIDER' || activeRole === 'TECHNICIAN') ? (
        /* 1a. Provider/customer: direct chat with the platform's support staff. A visitor who is not logged in sees
           the company info and logs in (number + OTP, on the right) when they tap the message box. */
        <MemberSupportCanvas
          userId={user?.id ?? null}
          onBack={() => setMobileView('LIST')}
          onRequireAuth={user ? undefined : () => handleOpenAuth('LOGIN')}
          onOpenOrders={user ? onOpenSupportOrders : undefined}
        />
      ) : activeRole === 'TECHNICIAN' && user ? (
        /* 1c. Technician: the job they opened and nothing else */
        <TechnicianCanvas userId={user.id} onBack={() => setMobileView('LIST')} onStartCall={handleStartCall} onSwitchAccount={onSwitchAccount} switchOptions={switchOptions} onChooseSwitch={onChooseSwitch} />
      ) : isStaffRole(activeRole) && user ? (
        /* 1b. Staff: one order's full picture and chat, or the empty landing canvas; tabs by permission */
        <AdminCanvas userId={user.id} activeRailTab={activeRailTab} onBack={() => setMobileView('LIST')} />
      ) : isProvider && activeProviderOrder && user ? (
        /* 2. Provider Order Workspace: full order info + live chat with the customer */
        <ProviderOrderWorkspace
          order={activeProviderOrder}
          userId={user.id}
          onBack={() => setMobileView('LIST')}
          onUpdateStatus={handleUpdateStatus}
          isUpdatingStatus={isUpdatingStatus}
          onStartCall={handleStartCall}
        />
      ) : isProvider ? (
        /* 2a. Provider landing: nothing open yet, just the header with Switch Account */
        <>
          <ChatEmptyHeader onSwitchAccount={onSwitchAccount} switchOptions={switchOptions} onChooseSwitch={onChooseSwitch} menuItems={[]} />
          <div className="flex-1 bg-surface" />
        </>
      ) : activeRailTab === 'ORDERS' && !isProvider && user ? (
        /* 3a. Customer Orders view: one order's full chat history */
        <CustomerOrdersCanvas userId={user.id} onBackMobile={() => setMobileView('LIST')} onOpenOrdersDrawer={openOrders} />
      ) : !isProvider && activeService && activeServiceId ? (
        /* 3. Customer Service Chat Canvas */
        <CustomerChatCanvas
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
          onOpenOrders={openOrders}
          isDarkMode={isDarkMode}
          userId={user?.id}
          selectedOrderId={selectedOrderId}
          onSelectOrderTab={onSelectOrderTab}
          onRequireAuth={() => handleOpenAuth('LOGIN')}
        />
      ) : (
        /* 4. WhatsApp Web Default Welcome Screen */
        <WelcomeScreen
          isAuthenticated={isAuthenticated}
          user={user}
          activeRole={activeRole}
          onOpenAuth={handleOpenAuth}
          onOpenSettings={onSwitchAccount}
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
