'use client';

import React from 'react';
import { RailSelection, RailTab } from '@/types/super-app.types';
import { User } from '@/types/auth.types';
import { isStaffRole } from '@/lib/roles';
import { CustomerNavigationRail } from './CustomerNavigationRail';
import { CustomerRailPlus } from './customer/CustomerRailPlus';
import { AdminNavigationRail } from './admin/AdminNavigationRail';
import { TeamButton } from './provider/team/TeamButton';
import { EarningsButton } from './provider/earnings/EarningsButton';
import { ProviderRailPlus } from './provider/ProviderRailPlus';
import { useOrderPanelStore } from '@/store/useOrderPanelStore';
import { newOrderMenu } from '@/lib/new-order-menu';

/** A provider's New order form, for their own customer by phone number. */
export const openProviderNewOrder = () => useOrderPanelStore.getState().open(null, 'providerOrder');

/** The provider's +: New order, or a Quotation to a customer before any order. */
export const providerPlusMenu = () => newOrderMenu('providerOrder', true);

interface NavigationRailProps {
  /** The selected tab, or ORDERS / ACCOUNT while that right-hand panel is open. */
  activeRailTab: RailSelection;
  onSelectTab: (tab: RailTab) => void;
  onOpenProfile: () => void;
  onOpenAuth: () => void;
  /** A customer's + lives in the sidebar header; while they owe money it moves to the rail (CustomerRailPlus). */
  onStartNewOrder?: () => void;
  user: User | null;
  activeRole: string | null;
  runningCount?: number;
  /** The rail's logo icon: back to the fresh home screen, with the Company Info drawer opened (owner, 2026-12-10). */
  onGoHome?: () => void;
  /** Phones: true while a chat fills the screen; the bottom bar steps aside like WhatsApp's. */
  hideOnPhone?: boolean;
}

/* One rail per kind of person: staff get the workspace rail (tabs by permission); everyone else the slim one. */
export function NavigationRail({ activeRailTab, onSelectTab, onOpenProfile, onOpenAuth, user, activeRole, runningCount = 0, onGoHome, hideOnPhone = false, onStartNewOrder }: NavigationRailProps) {
  if (isStaffRole(activeRole)) {
    return <AdminNavigationRail selection={activeRailTab} onSelectTab={onSelectTab} profilePhoto={user?.profilePhoto} onOpenAccount={onOpenProfile} onGoHome={onGoHome} hideOnPhone={hideOnPhone} />;
  }

  // Providers and technicians work from their order list: no orders tab. Only providers get a new-order button.
  const isWorkerView = activeRole === 'PROVIDER' || activeRole === 'TECHNICIAN';
  return (
    <CustomerNavigationRail
      isAuthenticated={Boolean(user)}
      selection={activeRailTab}
      onSelectTab={onSelectTab}
      // Every role's + is in the sidebar header. A provider's sits where Pay Now goes: while a due is open, Pay Now
      // takes that spot and the + moves to the rail, above the profile picture (ProviderRailPlus; owner, 2026-12-09).
      showOrdersTab={!isWorkerView}
      profilePhoto={user?.profilePhoto}
      onOpenAccount={user ? onOpenProfile : onOpenAuth}
      runningCount={runningCount}
      onGoHome={onGoHome}
      hideOnPhone={hideOnPhone}
      accountTitle={user ? `${user.name} (${activeRole})` : 'Profile / Login'}
      teamSlot={
        user && activeRole === 'PROVIDER' ? (
          <>
            <EarningsButton userId={user.id} variant="rail" />
            <TeamButton userId={user.id} variant="rail" />
            <ProviderRailPlus userId={user.id} />
          </>
        ) : user && !isWorkerView && onStartNewOrder ? (
          /* A customer with a due: Pay Now holds the header's spot, so their + sits here, above the profile picture. */
          <CustomerRailPlus userId={user.id} onStartNewOrder={onStartNewOrder} />
        ) : undefined
      }
    />
  );
}
