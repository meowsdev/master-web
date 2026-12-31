'use client';

import React from 'react';
import { useT } from '@/lib/i18n';
import Image from 'next/image';
import { Package } from 'lucide-react';
import { SwitchAccountState } from './switch-account/SwitchAccountButton';
import { GuestWelcome } from './GuestWelcome';
import { PlaceOrderEmptyState } from './PlaceOrderEmptyState';
import { ChatEmptyHeader } from './ChatEmptyHeader';
import { User } from '@/types/auth.types';

interface WelcomeScreenProps {
  isAuthenticated: boolean;
  user: User | null;
  activeRole: string | null;
  onOpenAuth: (mode?: 'LOGIN' | 'REGISTER') => void;
  onOpenSettings: () => void;
  switchAccount?: SwitchAccountState;
  onOpenOrders?: () => void;
  onLogout: () => void;
  /** Clients get a clean canvas whose only action is placing an order. */
  onStartNewOrder?: () => void;
  isDarkMode: boolean;
}

const ADMIN_DESCRIPTION =
  'You are active with Administrative privileges for platform governance, audits and monitoring.';

const ROLE_DESCRIPTIONS: Record<string, string> = {
  PARTNER: 'You are active as a Service Partner. Ready to manage service dispatches and job orders.',
  COUNSELOR: 'You are active as a Dedicated Counselor. Ready to consult incoming client inquiries.',
  SPECIALIST: 'You are active as a Field Specialist. Ready for assigned repair tasks and client location routing.',
  ADMIN: ADMIN_DESCRIPTION,
  MANAGER: ADMIN_DESCRIPTION,
  SUPPORT: 'You are active as Support Staff. Ready to resolve client disputes and service questions.',
};
const CLIENT_DESCRIPTION =
  'You are logged in as a Client and ready to consult counselors and book on-demand services.';

const QUICK_STEPS = [
  { icon: '💬', title: '1. Choose Service', text: 'Pick any service from the left list to open its chat window.' },
  {
    icon: '🛠️',
    title: '2. Direct In-Chat Booking',
    text: 'Click [Book Service] to select Dhaka address and schedule dispatch.',
  },
  {
    icon: '📞',
    title: '3. Live Consultation',
    text: 'Talk directly with specialist counselors via audio or video call.',
  },
];

/*
 * Signed-in landing canvas. Uses the same Figma surface as the guest view
 * (#EEF0F9 canvas, white bordered 12px cards, #38C792 actions); guests get GuestWelcome.
 * Only the look changed: copy, role descriptions and button handlers are as before.
 */
export function WelcomeScreen({
  isAuthenticated,
  user,
  activeRole,
  onOpenAuth,
  onOpenSettings,
  switchAccount,
  onOpenOrders,
  onLogout,
  onStartNewOrder,
}: WelcomeScreenProps) {
  const t = useT();
  if (!isAuthenticated) return <GuestWelcome onOpenAuth={onOpenAuth} />;
  const isClient = !activeRole || activeRole === 'CLIENT';
  if (isClient && onStartNewOrder) {
    return (
      <div className="flex min-w-0 flex-1 flex-col">
        <ChatEmptyHeader
          switchAccount={switchAccount}
          menuItems={[
            { label: 'My Orders', onSelect: () => onOpenOrders?.() },
            { label: 'Settings', onSelect: onOpenSettings },
            { label: 'Log out', onSelect: onLogout, isDanger: true },
          ]}
        />
        <PlaceOrderEmptyState onPlaceOrder={onStartNewOrder} />
      </div>
    );
  }

  const roleDescription = t((activeRole && ROLE_DESCRIPTIONS[activeRole]) || CLIENT_DESCRIPTION);
  const cardClass = 'rounded-[12px] border border-line bg-white';

  return (
    <div className="flex min-w-0 flex-1 flex-col overflow-auto bg-surface">
      <div className="m-auto flex w-full max-w-[640px] flex-col items-center gap-[24px] px-[24px] py-[48px] text-center">
        <div className="space-y-[12px]">
          <Image src="/chat-list/brand-logo.svg" alt="" width={64} height={64} className="mx-auto" />
          <h2 className="text-[32px] font-semibold tracking-[-0.64px] text-ink">
            {t('Welcome to')} <span className="text-primary">{t('Super app')}</span>
          </h2>
          <p className="mx-auto max-w-[480px] text-[16px] font-medium leading-relaxed text-muted">
            {t('Your instant specialist messaging and on-demand home service platform. Select any service from the left list to start live chatting with verified counselors.')}
          </p>
        </div>

        <div className={`${cardClass} w-full space-y-[16px] p-[24px]`}>
          <div className="flex items-center justify-center gap-[12px]">
            <div className="flex size-[48px] items-center justify-center rounded-full bg-primary text-[18px] font-bold text-white">
              {user?.name ? user.name[0].toUpperCase() : 'U'}
            </div>
            <div className="text-left">
              <h4 className="text-[18px] font-semibold tracking-[-0.36px] text-ink">{user?.name}</h4>
              <p className="text-[14px] font-medium text-muted">{user?.mobileNumber}</p>
              <span className="mt-[2px] inline-block rounded-[6px] border border-secondary bg-secondary px-[8px] py-[2px] text-[10px] font-bold uppercase text-ink">
                {t('Role')}: {activeRole || 'CLIENT'}
              </span>
            </div>
          </div>

          <p className="text-[14px] font-medium text-muted">{roleDescription}</p>

          <div className="flex flex-wrap items-center justify-center gap-[12px] pt-[4px]">
            <button
              onClick={onOpenOrders}
              className="flex cursor-pointer items-center gap-[6px] rounded-[12px] bg-primary px-[16px] py-[8px] text-[14px] font-semibold text-white transition-colors hover:bg-primary/90"
            >
              <Package className="h-4 w-4" />
              <span>{t('My Orders')}</span>
            </button>
            <button
              onClick={onOpenSettings}
              className="cursor-pointer rounded-[12px] border border-primary bg-white px-[16px] py-[8px] text-[14px] font-semibold text-primary transition-colors hover:bg-secondary"
            >
              {t('Switch Role / Settings')}
            </button>
            <button
              onClick={onLogout}
              className="cursor-pointer rounded-[12px] border border-[#f1c8c8] bg-[#fff3f3] px-[16px] py-[8px] text-[14px] font-semibold text-[#d64545] transition-colors hover:bg-[#ffe6e6]"
            >
              {t('Log out')}
            </button>
          </div>
        </div>

        <div className="grid w-full grid-cols-1 gap-[12px] text-left md:grid-cols-3">
          {QUICK_STEPS.map((step) => (
            <div key={step.title} className={`${cardClass} p-[16px]`}>
              <div className="mb-[6px] text-[20px]">{step.icon}</div>
              <h4 className="text-[14px] font-semibold tracking-[-0.28px] text-ink">{t(step.title)}</h4>
              <p className="mt-[4px] text-[12px] font-medium text-muted">{t(step.text)}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
