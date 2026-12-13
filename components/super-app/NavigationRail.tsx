'use client';

import React from 'react';
import { RailSelection, RailTab } from '@/types/super-app.types';
import { User } from '@/types/auth.types';
import { isStaffRole } from '@/lib/roles';
import { ClientNavigationRail } from './ClientNavigationRail';
import { ClientRailPlus } from './client/ClientRailPlus';
import { AdminNavigationRail } from './admin/AdminNavigationRail';
import { TeamButton } from './partner/team/TeamButton';
import { EarningsButton } from './partner/earnings/EarningsButton';
import { PartnerRailPlus } from './partner/PartnerRailPlus';
import { useOrderPanelStore } from '@/store/useOrderPanelStore';
import { newOrderMenu } from '@/lib/new-order-menu';

/** A partner's New order form, for their own client by phone number. */
export const openPartnerNewOrder = () => useOrderPanelStore.getState().open(null, 'partnerOrder');

/** The partner's +: New order, or a Quotation to a client before any order. */
export const partnerPlusMenu = () => newOrderMenu('partnerOrder', true);

interface NavigationRailProps {
  /** The selected tab, or ORDERS / ACCOUNT while that right-hand panel is open. */
  activeRailTab: RailSelection;
  onSelectTab: (tab: RailTab) => void;
  onOpenProfile: () => void;
  onOpenAuth: () => void;
  /** A client's + lives in the sidebar header; while they owe money it moves to the rail (ClientRailPlus). */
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

  // Partners and specialists work from their order list: no orders tab. Only partners get a new-order button.
  const isWorkerView = activeRole === 'PARTNER' || activeRole === 'SPECIALIST';
  return (
    <ClientNavigationRail
      isAuthenticated={Boolean(user)}
      selection={activeRailTab}
      onSelectTab={onSelectTab}
      // Every role's + is in the sidebar header. A partner's sits where Pay Now goes: while a due is open, Pay Now
      // takes that spot and the + moves to the rail, above the profile picture (PartnerRailPlus; owner, 2026-12-09).
      showOrdersTab={!isWorkerView}
      profilePhoto={user?.profilePhoto}
      onOpenAccount={user ? onOpenProfile : onOpenAuth}
      runningCount={runningCount}
      onGoHome={onGoHome}
      hideOnPhone={hideOnPhone}
      accountTitle={user ? `${user.name} (${activeRole})` : 'Profile / Login'}
      teamSlot={
        user && activeRole === 'PARTNER' ? (
          <>
            <EarningsButton userId={user.id} variant="rail" />
            <TeamButton userId={user.id} variant="rail" />
            <PartnerRailPlus userId={user.id} />
          </>
        ) : user && !isWorkerView && onStartNewOrder ? (
          /* A client with a due: Pay Now holds the header's spot, so their + sits here, above the profile picture. */
          <ClientRailPlus userId={user.id} onStartNewOrder={onStartNewOrder} />
        ) : undefined
      }
    />
  );
}
