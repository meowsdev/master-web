'use client';

import React from 'react';
import { PlaceOrderPanel } from '@/components/modals/place-order/PlaceOrderPanel';
import { AuthModal } from '@/components/modals/AuthModal';
import { CallingModal } from '@/components/modals/CallingModal';
import { SwitchAccountState } from './switch-account/SwitchAccountButton';
import { ProfileEditorModal } from '@/components/modals/ProfileEditorModal';
import { ServicePreviewPanel } from '@/components/modals/ServicePreviewPanel';
import { Service } from '@/types/service.types';
import { Order } from '@/types/order.types';
import { User } from '@/types/auth.types';

interface SuperAppModalsProps {
  isDarkMode: boolean;
  user: User | null;
  activeService: Service | null;
  // Place Order panel
  isPlaceOrderOpen: boolean;
  onClosePlaceOrder: () => void;
  placeOrderServiceId: string | null;
  onOrderPlaced: (order: Order) => void;
  // Auth Modal
  isAuthModalOpen: boolean;
  onCloseAuth: () => void;
  authInitialMode: 'LOGIN' | 'REGISTER';
  // Calling Modal
  isCallingModalOpen: boolean;
  onCloseCalling: () => void;
  callType: 'voice' | 'video';
  // Sound on/off (a row of the profile panel) and log out
  soundEnabled: boolean;
  onToggleSound: () => void;
  onLogout: () => void;
  /** Members only: a Switch Account button in the profile on phones. */
  switchAccount?: SwitchAccountState;
  // Profile Editor
  isProfileEditorOpen: boolean;
  onCloseProfileEditor: () => void;
  onUserUpdated: (u: User) => void;
  // Service Details Drawer
  isServiceDetailsOpen: boolean;
  onCloseServiceDetails: () => void;
  onOpenBooking: () => void;
}

/* The app-wide drawers and modals, shared by every role. */
export function SuperAppModals({
  isDarkMode,
  user,
  activeService,
  isPlaceOrderOpen,
  onClosePlaceOrder,
  placeOrderServiceId,
  onOrderPlaced,
  isAuthModalOpen,
  onCloseAuth,
  authInitialMode,
  isCallingModalOpen,
  onCloseCalling,
  callType,
  soundEnabled,
  onToggleSound,
  switchAccount,
  onLogout,
  isProfileEditorOpen,
  onCloseProfileEditor,
  onUserUpdated,
  isServiceDetailsOpen,
  onCloseServiceDetails,
  onOpenBooking,
}: SuperAppModalsProps) {
  return (
    <>
      {isPlaceOrderOpen && (
        <PlaceOrderPanel
          initialServiceId={placeOrderServiceId}
          onClose={onClosePlaceOrder}
          onPlaced={onOrderPlaced}
        />
      )}

      <AuthModal
        isOpen={isAuthModalOpen}
        onClose={onCloseAuth}
        initialMode={authInitialMode}
        isDarkMode={isDarkMode}
      />

      {isCallingModalOpen && (
        <CallingModal
          isOpen={isCallingModalOpen}
          onClose={onCloseCalling}
          service={activeService}
          callType={callType}
          isDarkMode={isDarkMode}
        />
      )}

      <ProfileEditorModal
        isOpen={isProfileEditorOpen}
        onClose={onCloseProfileEditor}
        user={user}
        onUserUpdated={onUserUpdated}
        isDarkMode={isDarkMode}
        onLogout={onLogout}
        switchAccount={switchAccount}
        soundEnabled={soundEnabled}
        onToggleSound={onToggleSound}
      />

      {/* The same "Service info" panel guests get; here its button starts a booking. */}
      <ServicePreviewPanel
        service={isServiceDetailsOpen ? activeService : null}
        onClose={onCloseServiceDetails}
        primaryActionLabel="Book Service"
        onPrimaryAction={() => {
          onCloseServiceDetails();
          onOpenBooking();
        }}
      />
    </>
  );
}
