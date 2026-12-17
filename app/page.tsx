'use client';

import React, { useState, useEffect, useMemo, useCallback, useSyncExternalStore } from 'react';
import { toast } from 'sonner';
import { useAuthStore } from '@/store/useAuthStore';
import { logoutUser } from '@/lib/logout';
import { RailTab } from '@/types/super-app.types';

// Custom Hooks
import { useServicesFilter } from '@/hooks/useServicesFilter';
import { useSuperAppAudio } from '@/hooks/useSuperAppAudio';
import { useSuperAppChat } from '@/hooks/useSuperAppChat';
import { usePartnerOrders } from '@/hooks/usePartnerOrders';
import { useSpecialistJobAlerts } from '@/hooks/useSpecialistJobAlerts';
import { useCounselorOrderAlerts } from '@/hooks/useCounselorOrderAlerts';
import { useChatNotifications } from '@/hooks/useChatNotifications';
import { useCallSignals } from '@/hooks/useCall';
import { CallScreen } from '@/components/call/CallScreen';
import { ImageViewer } from '@/components/ui/ImageViewer';
import { useArrivalReminders } from '@/hooks/useArrivalReminders';
import { useSuperAppModals } from '@/hooks/useSuperAppModals';
import { useGuestServicePreview } from '@/hooks/useGuestServicePreview';
import { useClientOrderTabSelection } from '@/hooks/useClientOrderTabSelection';
import { useSupportChatNavigation } from '@/hooks/useSupportChatNavigation';
import { useServiceSelectionReadSync } from '@/hooks/useServiceSelectionReadSync';

// Super App UI Components
import { NavigationRail } from '@/components/super-app/NavigationRail';
import { MessageSeenPanel } from '@/components/super-app/order-chat/MessageSeenPanel';
import { SuperAppSidebar } from '@/components/super-app/SuperAppSidebar';
import { MainCanvasArea } from '@/components/super-app/MainCanvasArea';
import { ServicePreviewPanel } from '@/components/modals/ServicePreviewPanel';
import { SuperAppModals } from '@/components/super-app/SuperAppModals';
import { CatalogPanels } from '@/components/modals/catalog/CatalogPanels';
import { OrderConfirmFlowPanels } from '@/components/modals/order-confirm/OrderConfirmFlowPanels';
import { OrderAdvanceReminder } from '@/components/modals/order-confirm/OrderAdvanceReminder';
import { SpecialistProfileGate } from '@/components/super-app/specialist/SpecialistProfileGate';
import { OnlinePaymentReturn } from '@/components/super-app/payment/OnlinePaymentReturn';
import { OpenProfileProvider } from '@/components/super-app/ProfileTrigger';
import { useCatalogPanelStore } from '@/store/useCatalogPanelStore';
import { useOrderHistoryStore } from '@/store/useOrderHistoryStore';
import { useOrderListChipRequest } from '@/store/useOrderListChipRequest';
import { useAdminCatalogStore } from '@/store/useAdminCatalogStore';
import { useSupportChatStore } from '@/store/useSupportChatStore';
import { useOrderPanelStore } from '@/store/useOrderPanelStore';
import { useHomeViewStore } from '@/store/useHomeViewStore';
import { UserProfilePanel } from '@/components/super-app/order-chat/UserProfilePanel';
import { CompanyProfilePanel } from '@/components/super-app/support/CompanyProfilePanel';
import { PartnerKycPanel } from '@/components/super-app/kyc/PartnerKycPanel';
import { PartnerTermsGate } from '@/components/super-app/kyc/PartnerTermsGate';
import { SwitchAccountDialog } from '@/components/super-app/switch-account/SwitchAccountDialog';
import { AreaNotCoveredDialog } from '@/components/super-app/AreaNotCoveredDialog';
import { useSwitchAccount } from '@/components/super-app/switch-account/useSwitchAccount';
import { isStaffRole } from '@/lib/roles';
import { UserRole } from '@/types/auth.types';
import { isPhoneScreen } from '@/lib/is-phone';

import { AppShellLoading } from '@/components/ui/AppShellLoading';
const emptySubscribe = () => () => {};

/*
 * The one WhatsApp-style app for every role: rail, list, canvas. What each part shows is decided by the role
 * (client, partner, specialist) or, for staff, by their permissions (lib/roles.ts).
 */
export default function SuperAppPage() {
  const isMounted = useSyncExternalStore(emptySubscribe, () => true, () => false);
  const { user, isAuthenticated, activeRole, setUser } = useAuthStore();

  const isPartner = Boolean(isAuthenticated && (activeRole === 'PARTNER' || user?.role === 'PARTNER'));

  // The app ships light-only for now; every component still receives the flag so a dark theme can return later.
  const isDarkMode = false;

  const [soundEnabled, setSoundEnabled] = useState(() => {
    return typeof window !== 'undefined' ? localStorage.getItem('superapp_sound') !== 'false' : true;
  });

  const { playSound } = useSuperAppAudio(soundEnabled);

  const toggleSound = useCallback(() => {
    setSoundEnabled((prev) => {
      const next = !prev;
      try { localStorage.setItem('superapp_sound', String(next)); } catch {}
      toast.info(`Sound: ${next ? 'ON' : 'OFF'}`);
      return next;
    });
  }, []);

  const [activeRailTab, setActiveRailTab] = useState<RailTab>('CHATS');
  const modals = useSuperAppModals();

  const {
    activeServiceId,
    setActiveServiceId,
    serviceMessages,
    mobileView,
    setMobileView,
    handleSelectService,
    handleCompleteOrder,
    handleReopenOrderRevision,
    handleClearChat,
    activeOrder,
    activeOrderMessageId,
    runningServiceIds,
    serviceLastActivity,
    resetChatSession,
  } = useSuperAppChat({ playSound, userId: user?.id });

  const {
    dbServices,
    isServicesLoading,
    searchQuery,
    setSearchQuery,
    setIsSearchFocused,
    activeFilterChip,
    setActiveFilterChip,
    filteredServices,
    categoryNames,
    serviceKind,
    setServiceKind,
    conversationByServiceId,
  } = useServicesFilter({ runningServiceIds, serviceLastActivity });

  const {
    orders: partnerOrders,
    isLoading: isPartnerOrdersLoading,
    activeOrderId,
    setActiveOrderId,
    activeOrder: activePartnerOrder,
    handleUpdateStatus,
    isUpdatingStatus,
  } = usePartnerOrders({ isPartner, userId: user?.id, playSound });

  // Every role: a new message in any of their chats rings at once (socket), with unread badges and the tab count.
  useChatNotifications({ userId: isAuthenticated ? user?.id : null, playSound });
  // Calls (WebRTC): incoming calls ring here for every role, and the one call screen shows on top (docs/calls.md).
  useCallSignals(isAuthenticated ? user?.id : null);
  // A specialist hears at once when their partner gives them a job or takes one off them.
  useSpecialistJobAlerts({ isSpecialist: Boolean(isAuthenticated && activeRole === 'SPECIALIST'), userId: user?.id, playSound });
  // A counselor hears at once when an order is given or handed to them (popup + sound).
  useCounselorOrderAlerts({ isCounselor: Boolean(isAuthenticated && user?.role === 'COUNSELOR'), userId: user?.id, playSound });
  // Partner or specialist: "2 hours left" before a taken order's slot starts.
  useArrivalReminders({ isEnabled: Boolean(isAuthenticated && (isPartner || activeRole === 'SPECIALIST')), userId: user?.id, playSound });

  const activeService = useMemo(() => {
    if (!activeServiceId) return null;
    return dbServices.find((s) => s.id === activeServiceId) || null;
  }, [dbServices, activeServiceId]);

  const currentMessages = useMemo(() => {
    if (!activeServiceId) return [];
    return serviceMessages[activeServiceId] || [];
  }, [serviceMessages, activeServiceId]);

  useEffect(() => {
    if (typeof document !== 'undefined') {
      document.documentElement.classList.toggle('dark', isDarkMode);
    }
  }, [isDarkMode]);

  const handleLogout = useCallback(() => {
    // Revokes the server session, clears cookies, wipes caches and tells the
    // other tabs; resetChatSession also drops the in-memory chat state.
    resetChatSession();
    void logoutUser();
    toast.info('Logged out');
  }, [resetChatSession]);

  const handleStartCall = useCallback(
    (type: 'voice' | 'video') => {
      if (!isAuthenticated) {
        toast.info('Please log in with your phone number to start a consultation call.');
        modals.handleOpenAuth();
        return;
      }
      modals.setCallType(type);
      modals.setIsCallingModalOpen(true);
    },
    [isAuthenticated, modals]
  );

  const handleSelectServiceWithReadSync = useServiceSelectionReadSync({
    userId: user?.id,
    conversationByServiceId,
    selectService: handleSelectService,
  });

  // Logged-out visitors see a service's public page; Contact Now leads through login to its chat.
  const { previewService, closePreview, handleContactNow, cancelContact } = useGuestServicePreview({
    isAuthenticated,
    onOpenAuth: () => modals.handleOpenAuth('LOGIN'),
    onOpenChat: (service) => {
      // They came to contact this service: skip the profile panel and land in its chat.
      modals.setIsAuthModalOpen(false);
      handleSelectServiceWithReadSync(service);
    },
  });

  // Both the header "Book Service" button and the + buttons open the Place Order panel.
  // Whether an order is allowed (e.g. one active order per service) is the backend's call.
  const handleOpenBooking = () => {
    if (!isAuthenticated) {
      toast.info('Please log in with your phone number to book services.');
      modals.handleOpenAuth();
      return;
    }
    modals.openPlaceOrder(activeService?.id ?? null);
  };

  const { selectedOrderId, selectOrderTab, handleOrderPlaced } = useClientOrderTabSelection({
    userId: user?.id,
    activeService,
    dbServices,
    closePlaceOrderPanel: () => modals.setIsPlaceOrderOpen(false),
    selectService: handleSelectServiceWithReadSync,
  });

  const { openSupportChat, leaveSupportChat } = useSupportChatNavigation({
    setActiveRailTab,
    setMobileView,
    deselectChats: () => { setActiveServiceId(null); setActiveOrderId(null); },
  });

  // Support's call question (docs/calls.md): "about my order? yes" leaves Support for the member's order list, on the
  // chip that shows their running orders, to open one and message or call inside it (support answers there).
  const handleOpenSupportOrders = (chip: string) => {
    if (!user) return;
    modals.closeSidePanels();
    useOrderListChipRequest.getState().request(chip);
    // Clients keep their orders under the Orders icon; partners and specialists on the main list.
    if (activeRole === UserRole.SPECIALIST || isPartner) leaveSupportChat();
    else setActiveRailTab('ORDERS');
    setMobileView('LIST');
  };

  // Home: back to the screen a fresh login lands on, with the right-hand drawer closed. The guest header's full
  // logo does this (owner, 2026-12-10). Only closes what is open; it never logs out, deletes anything or ends a
  // running call, and every chat and order is still there to reopen.
  const handleGoHome = () => {
    setHomeRequest((count) => count + 1);
    setActiveRailTab('CHATS');
    setActiveServiceId(null);
    setActiveOrderId(null);
    // Staff and specialists keep their open order, service and member chat in stores, not in this page.
    if (user) useOrderHistoryStore.getState().select(user.id, null);
    useAdminCatalogStore.getState().selectMainService(null);
    useSupportChatStore.getState().reset();
    modals.closeSidePanels();
    closePreview();
    setMobileView('LIST');
    setSearchQuery('');
    setActiveFilterChip('All');
  };

  // Home shows the welcome landing in the middle (the banner slider and the company's pages), for a signed-in
  // person too (owner, 2026-12-10). Opened by an effect, after the move home has committed, so the canvas's own
  // "anything else was chosen" check (MainCanvasArea) cannot shut it straight away.
  const [homeRequest, setHomeRequest] = useState(0);
  useEffect(() => {
    if (homeRequest > 0) useHomeViewStore.getState().open();
  }, [homeRequest]);

  // The rail's logo icon, in every role (owner, 2026-12-10): home first, then Company Info (the Support chat's
  // drawer). Opened by an effect, after the move home has committed, so a Support chat closing on its way out
  // cannot shut the drawer straight away.
  const [companyInfoRequest, setCompanyInfoRequest] = useState(0);
  useEffect(() => {
    if (companyInfoRequest > 0) useOrderPanelStore.getState().open(null, 'companyProfile');
  }, [companyInfoRequest]);
  const handleBrandClick = () => {
    handleGoHome();
    setCompanyInfoRequest((count) => count + 1);
  };

  // Switch Account: client ⇄ partner on the same number, or "become a partner?" → KYC. After a switch the
  // whole app is on the other side, so it starts again from home.
  const switchAccount = useSwitchAccount({
    user,
    onSwitched: (me) => {
      setUser(me);
      handleGoHome();
    },
  });
  const kycPanelOpen = useOrderPanelStore((state) => state.kind === 'partnerKyc');
  const profileUserId = useOrderPanelStore((state) => (state.kind === 'userProfile' ? state.orderId : null));
  // "Who has seen it" for one of my chat messages (the message itself is in useMessageSeenStore).
  const isMessageSeenOpen = useOrderPanelStore((state) => state.kind === 'messageSeen');

  if (!isMounted) {
    return (
      // The frame (rail, list, canvas) at once, each area waiting on its own, until the page has started.
      <AppShellLoading />
    );
  }

  const bgMain = isDarkMode ? 'bg-[#0b141a] text-muted' : 'bg-surface text-[#111b21]';
  // The + buttons and the Place Order card open the custom request form (the same one as the "Not in the list?" card);
  // the client picks the category and main service inside it. A visitor who is not signed in fills it too and
  // verifies their number by OTP at the end, which signs them in and places the order.
  const handleStartNewOrder = () => {
    setActiveRailTab('CHATS');
    useCatalogPanelStore.getState().openCustom(null);
  };
  const runningBadgeCount = isPartner ? partnerOrders.length : runningServiceIds.length;
  const openProfile = () => modals.setIsProfileEditorOpen(true);

  return (
    // Phones: a column (list or chat, then the rail as a bottom bar); wider screens: rail, list and chat side by side.
    // h-dvh follows the phone browser's own bars, so the bottom bar and the message box are never hidden under them.
    <div className={`flex h-dvh w-screen flex-col overflow-hidden font-sans md:flex-row ${bgMain}`}>
      {/* 1. Far-left navigation rail */}
      <NavigationRail
        activeRailTab={modals.isOrdersDrawerOpen ? 'ORDERS' : modals.isProfileEditorOpen || modals.isAuthModalOpen ? 'ACCOUNT' : activeRailTab}
        onSelectTab={(tab) => {
          setActiveRailTab(tab);
          if (tab === 'CHATS') modals.closeSidePanels();
        }}
        onOpenProfile={() => modals.setIsProfileEditorOpen(true)}
        onOpenAuth={() => modals.handleOpenAuth('LOGIN')}
        onStartNewOrder={handleStartNewOrder}
        user={user}
        activeRole={activeRole}
        runningCount={runningBadgeCount}
        // The rail's logo icon: home and the Company Info drawer; the guest header's full logo is plain home.
        onGoHome={handleBrandClick}
        hideOnPhone={mobileView === 'CHAT'}
      />

      {/* 2. Middle column: the list for this role. Its header photo and name open the profile, like the rail's icon. */}
      <OpenProfileProvider value={isAuthenticated ? openProfile : null}>
      <SuperAppSidebar
        activeRailTab={activeRailTab}
        onSelectRailTab={setActiveRailTab}
        mobileView={mobileView}
        setMobileView={setMobileView}
        isDarkMode={isDarkMode}
        onOpenOrders={modals.openOrders}
        onStartNewOrder={handleStartNewOrder}
        onOpenAuth={modals.handleOpenAuth}
        onBrandClick={handleGoHome}
        isAuthenticated={isAuthenticated}
        isPartner={isPartner}
        user={user}
        activeRole={activeRole}
        partnerOrders={partnerOrders}
        isPartnerOrdersLoading={isPartnerOrdersLoading}
        activeOrderId={activeOrderId}
        setActiveOrderId={(id) => { if (id) leaveSupportChat(); setActiveOrderId(id); }}
        onOpenSupport={openSupportChat}
        onLeaveSupport={leaveSupportChat}
        isSupportOpen={activeRailTab === 'SUPPORT'}
        onOpenProfile={() => modals.setIsProfileEditorOpen(true)}
        searchQuery={searchQuery}
        setSearchQuery={setSearchQuery}
        setIsSearchFocused={setIsSearchFocused}
        activeFilterChip={activeFilterChip}
        setActiveFilterChip={setActiveFilterChip}
        runningServiceIds={runningServiceIds}
        filteredServices={filteredServices}
        categoryNames={categoryNames}
        serviceKind={serviceKind}
        setServiceKind={setServiceKind}
        allDbServicesCount={dbServices.length}
        isServicesLoading={isServicesLoading}
        activeServiceId={activeServiceId}
        // Everyone opens the main service's chat: guests see its Services tab (cards, details, cart) and log in to order.
        // Opening a main service's chat also opens its Overview, FAQ, How to Order, Review and Details on the right.
        onSelectService={(service) => {
          leaveSupportChat();
          if (isAuthenticated) handleSelectServiceWithReadSync(service);
          else {
            modals.closeSidePanels();
            handleSelectService(service);
          }
          // Wider screens: its details open beside the packages. Phones: they would cover the packages (the one screen),
          // so they wait for a tap on the chat's title instead.
          if (service.isMainService && !isPhoneScreen()) useCatalogPanelStore.getState().openMainService(service.id);
        }}
        serviceMessages={serviceMessages}
        conversationByServiceId={conversationByServiceId}
      />
      </OpenProfileProvider>

      {/* 3. Right: the open chat / order for this role */}
      <MainCanvasArea
        activeRailTab={activeRailTab}
        isSidePanelOpen={modals.isAnySidePanelOpen || previewService !== null}
        mobileView={mobileView}
        setMobileView={setMobileView}
        isPartner={isPartner}
        activePartnerOrder={activePartnerOrder}
        handleUpdateStatus={handleUpdateStatus}
        isUpdatingStatus={isUpdatingStatus}
        activeService={activeService}
        activeServiceId={activeServiceId}
        setActiveServiceId={setActiveServiceId}
        activeOrder={activeOrder}
        activeOrderMessageId={activeOrderMessageId}
        currentMessages={currentMessages}
        handleOpenBooking={handleOpenBooking}
        handleStartCall={handleStartCall}
        handleClearChat={handleClearChat}
        setIsServiceDetailsOpen={modals.setIsServiceDetailsOpen}
        handleCompleteOrder={handleCompleteOrder}
        isAuthenticated={isAuthenticated}
        handleOpenAuth={modals.handleOpenAuth}
        openOrders={modals.openOrders}
        onStartNewOrder={handleStartNewOrder}
        selectedOrderId={selectedOrderId}
        onSelectOrderTab={selectOrderTab}
        onSwitchAccount={switchAccount.start}
        switchOptions={switchAccount.options}
        onChooseSwitch={(option) => void switchAccount.choose(option)}
        handleLogout={handleLogout}
        isDarkMode={isDarkMode}
        user={user}
        activeRole={activeRole}
        onOpenSupportOrders={handleOpenSupportOrders}
      />

      {/* 4. Global drawers & modals */}
      <SuperAppModals
        isDarkMode={isDarkMode}
        user={user}
        isAuthenticated={isAuthenticated}
        isPlaceOrderOpen={modals.isPlaceOrderOpen}
        onClosePlaceOrder={() => modals.setIsPlaceOrderOpen(false)}
        placeOrderServiceId={modals.placeOrderServiceId}
        onOrderPlaced={handleOrderPlaced}
        activeService={activeService}
        isAuthModalOpen={modals.isAuthModalOpen}
        onCloseAuth={() => { modals.setIsAuthModalOpen(false); cancelContact(); }}
        authInitialMode={modals.authInitialMode}
        onOpenAuth={modals.handleOpenAuth}
        isCallingModalOpen={modals.isCallingModalOpen}
        onCloseCalling={() => modals.setIsCallingModalOpen(false)}
        callType={modals.callType}
        soundEnabled={soundEnabled}
        onToggleSound={toggleSound}
        onLogout={handleLogout}
        // Phones have no empty canvas header to switch from, so the profile offers it. Staff do not switch.
        onSwitchAccount={isStaffRole(activeRole) ? undefined : switchAccount.start}
        isProfileEditorOpen={modals.isProfileEditorOpen}
        onCloseProfileEditor={() => modals.setIsProfileEditorOpen(false)}
        onUserUpdated={setUser}
        isServiceDetailsOpen={modals.isServiceDetailsOpen}
        onCloseServiceDetails={() => modals.setIsServiceDetailsOpen(false)}
        onOpenBooking={handleOpenBooking}
        isOrdersDrawerOpen={modals.isOrdersDrawerOpen}
        onCloseOrdersDrawer={() => modals.setIsOrdersDrawerOpen(false)}
        onOrderRevisionRequested={handleReopenOrderRevision}
        onSelectServiceById={(id) => { const target = dbServices.find((s) => s.id === id); if (target) handleSelectServiceWithReadSync(target); }}
      />

      {/* Any picture full screen in this tab, with zoom (chat photos, KYC documents). */}
      <ImageViewer />

      {/* Voice / video calls: ringing, the running call and "call ended", for every role. */}
      {isAuthenticated && <CallScreen />}

      {/* 5. The Services tab's right-hand panels (sub-service details, cart checkout, custom request) */}
      <CatalogPanels onOrderPlaced={handleOrderPlaced} />
      {/* After an order is confirmed: the notice to agree to (owner, 2026-12-17). The order stands either way. */}
      <OrderConfirmFlowPanels />
      {/* Back from the gateway's payment page: how it went (owner, 2026-12-17). */}
      <OnlinePaymentReturn />
      {/* A specialist with an unfinished profile fills it in before anything else (owner, 2026-12-17). */}
      {isAuthenticated && user && activeRole === UserRole.SPECIALIST && (
        <SpecialistProfileGate user={user} onUserUpdated={setUser} onLogout={handleLogout} />
      )}
      {/* Opening the app with a running order that owes money: the offer to pay now, once a visit (owner, 2026-12-17). */}
      <OrderAdvanceReminder enabled={Boolean(isAuthenticated && activeRole === UserRole.CLIENT)} />

      {/* The verification (KYC): a partner's, or a client's who chose to become one through Switch Account. */}
      {kycPanelOpen && user && <PartnerKycPanel userId={user.id} onClose={() => useOrderPanelStore.getState().close()} />}
      {/* Company Info: one drawer for the Support chat and the rail's logo icon (every role). */}
      <CompanyProfilePanel />
      {/* A chat member's profile, opened by tapping their name on a message (WhatsApp's contact info). */}
      {profileUserId && user && <UserProfilePanel key={profileUserId} viewerId={user.id} userId={profileUserId} onClose={() => useOrderPanelStore.getState().close()} />}
      {isMessageSeenOpen && <MessageSeenPanel onClose={() => useOrderPanelStore.getState().close()} />}
      {/* A verified partner accepts newly published partner terms once, before carrying on. */}
      {user && activeRole === 'PARTNER' && <PartnerTermsGate userId={user.id} />}
      {switchAccount.prompt && (
        <SwitchAccountDialog
          prompt={switchAccount.prompt}
          isBusy={switchAccount.isBusy}
          onConfirm={switchAccount.confirm}
          onCancel={switchAccount.cancel}
          options={switchAccount.options ?? []}
          onChoose={(option) => void switchAccount.choose(option)}
          isSpecialist={Boolean(user && (user.role === UserRole.SPECIALIST || user.availableRoles?.includes(UserRole.SPECIALIST)))}
        />
      )}

      {/* An order no partner could take: the area is not covered yet, the request was kept. */}
      <AreaNotCoveredDialog />

      {!isAuthenticated && (
        <ServicePreviewPanel service={modals.isAnySidePanelOpen ? null : previewService} onClose={closePreview} primaryActionLabel="Contact Now" onPrimaryAction={handleContactNow} />
      )}
    </div>
  );
}
