'use client';

import React from 'react';
import { RailSelection, RailTab } from '@/types/super-app.types';
import { User } from '@/types/auth.types';
import { isStaffRole } from '@/lib/roles';
import { CustomerNavigationRail } from './CustomerNavigationRail';
import { AdminNavigationRail } from './admin/AdminNavigationRail';
import { TeamButton } from './provider/team/TeamButton';
import { EarningsButton } from './provider/earnings/EarningsButton';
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
  /** Kept for callers: a customer's + now lives only in the sidebar header, not on the rail. */
  onStartNewOrder?: () => void;
  user: User | null;
  activeRole: string | null;
  runningCount?: number;
  /** The logo: back to the fresh home screen. */
  onGoHome?: () => void;
}

/* One rail per kind of person: staff get the workspace rail (tabs by permission); everyone else the slim one. */
export function NavigationRail({ activeRailTab, onSelectTab, onOpenProfile, onOpenAuth, user, activeRole, runningCount = 0, onGoHome }: NavigationRailProps) {
  if (isStaffRole(activeRole)) {
    return <AdminNavigationRail selection={activeRailTab} onSelectTab={onSelectTab} profilePhoto={user?.profilePhoto} onOpenAccount={onOpenProfile} onGoHome={onGoHome} />;
  }

  // Providers and technicians work from their order list: no orders tab. Only providers get a new-order button.
  const isWorkerView = activeRole === 'PROVIDER' || activeRole === 'TECHNICIAN';
  return (
    <CustomerNavigationRail
      isAuthenticated={Boolean(user)}
      selection={activeRailTab}
      onSelectTab={onSelectTab}
      // Providers' + opens their own New order form. Customers and technicians have no + on the rail: theirs is in the
      // sidebar header (a technician's opens the same form for a Custom order only, made for their provider).
      onStartNewOrder={activeRole === 'PROVIDER' ? openProviderNewOrder : undefined}
      newMenu={activeRole === 'PROVIDER' ? providerPlusMenu() : undefined}
      showOrdersTab={!isWorkerView}
      profilePhoto={user?.profilePhoto}
      onOpenAccount={user ? onOpenProfile : onOpenAuth}
      runningCount={runningCount}
      onGoHome={onGoHome}
      accountTitle={user ? `${user.name} (${activeRole})` : 'Profile / Login'}
      teamSlot={
        user && activeRole === 'PROVIDER' ? (
          <>
            <EarningsButton userId={user.id} variant="rail" />
            <TeamButton userId={user.id} variant="rail" />
          </>
        ) : undefined
      }
    />
  );
}
