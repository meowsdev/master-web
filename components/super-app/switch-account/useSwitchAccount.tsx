'use client';

import { useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { authService } from '@/services/auth.service';
import { providerKycService } from '@/services/provider-kyc.service';
import { useOrderPanelStore } from '@/store/useOrderPanelStore';
import { User, UserRole } from '@/types/auth.types';
import { myKycQueryKey } from '../kyc/ProviderKycPanel';

/** What the Switch Account dialog is asking. CHOOSE: which side (a technician has three). */
export type SwitchPrompt = 'BECOME_PROVIDER' | 'TO_PROVIDER' | 'TO_CUSTOMER' | 'TO_TECHNICIAN' | 'CHOOSE';

/** One choice of the Switch Account menu (technicians, and those who still have a technician side). */
export interface SwitchOption {
  role: UserRole;
  label: string;
}

const OPTION_LABEL: Partial<Record<UserRole, string>> = {
  [UserRole.PROVIDER]: 'Switch to Provider',
  [UserRole.CUSTOMER]: 'Switch to Customer',
  [UserRole.TECHNICIAN]: 'Switch to Technician',
};

const apiError = (error: unknown, fallback: string) => {
  const message = (error as { response?: { data?: { message?: string | string[] } } })?.response?.data?.message;
  return (Array.isArray(message) ? message[0] : message) || fallback;
};

const isNotFound = (error: unknown) => (error as { response?: { status?: number } })?.response?.status === 404;

/*
 * Switch Account for one number with two sides. A customer who is a verified provider too is asked to switch to
 * provider; one who is not is asked whether they want to become one (Yes opens the KYC; one already sent opens
 * straight to where it stands). A provider is asked to switch to customer. Every press asks the server first, so an
 * approval that just happened is seen at once. A technician has three sides (technician, customer, provider after a
 * KYC) and picks from a menu (`options` / `choose`). Staff have no Switch Account button at all.
 */
export function useSwitchAccount({ user, onSwitched }: { user: User | null; onSwitched: (me: User) => void }) {
  const queryClient = useQueryClient();
  const [prompt, setPrompt] = useState<SwitchPrompt | null>(null);
  const [isBusy, setIsBusy] = useState(false);

  const openKyc = () => useOrderPanelStore.getState().open(null, 'providerKyc');

  // A technician (or someone who can go back to being one) picks from a menu: Provider, Customer, Technician, without
  // the side they are on. Provider is always offered: without an approved KYC it starts (or shows) the KYC.
  const hasThreeSides = user?.role === UserRole.TECHNICIAN || Boolean(user?.availableRoles?.includes(UserRole.TECHNICIAN));
  const options: SwitchOption[] | null =
    user && hasThreeSides
      ? [UserRole.PROVIDER, UserRole.CUSTOMER, UserRole.TECHNICIAN]
          .filter((role) => role !== user.role && (role !== UserRole.TECHNICIAN || user.availableRoles?.includes(UserRole.TECHNICIAN)))
          .map((role) => ({ role, label: OPTION_LABEL[role]! }))
      : null;

  /** Toward the provider side: switch when verified, else the KYC (where it stands, or "become a provider?"). */
  const towardProvider = async (me: User) => {
    if (me.availableRoles?.includes(UserRole.PROVIDER)) return setPrompt('TO_PROVIDER');
    // Already applied: show where the KYC stands instead of asking again.
    const kyc = await providerKycService.getMine().catch((error: unknown) => (isNotFound(error) ? null : Promise.reject(error)));
    if (kyc?.kyc) {
      queryClient.setQueryData(myKycQueryKey(me.id), kyc);
      openKyc();
    } else setPrompt('BECOME_PROVIDER');
  };

  const start = async () => {
    if (!user || isBusy) return;
    if (options) return setPrompt('CHOOSE');
    setIsBusy(true);
    try {
      const me = await authService.getMe();
      if (me.role === UserRole.PROVIDER) setPrompt('TO_CUSTOMER');
      else if (me.role === UserRole.CUSTOMER) await towardProvider(me);
    } catch (error) {
      toast.error(apiError(error, 'এখন সুইচ করা যাচ্ছে না, একটু পরে চেষ্টা করুন।'));
    } finally {
      setIsBusy(false);
    }
  };

  /** A choice from the menu: asks the server first (an approval may have just happened), then the one question. */
  const choose = async (role: UserRole) => {
    if (!user || isBusy) return;
    setIsBusy(true);
    try {
      const me = await authService.getMe();
      if (role === UserRole.PROVIDER) await towardProvider(me);
      else setPrompt(role === UserRole.TECHNICIAN ? 'TO_TECHNICIAN' : 'TO_CUSTOMER');
    } catch (error) {
      toast.error(apiError(error, 'এখন সুইচ করা যাচ্ছে না, একটু পরে চেষ্টা করুন।'));
    } finally {
      setIsBusy(false);
    }
  };

  const confirm = async () => {
    if (!user || !prompt || prompt === 'CHOOSE') return;
    setIsBusy(true);
    try {
      if (prompt === 'BECOME_PROVIDER') {
        queryClient.setQueryData(myKycQueryKey(user.id), await providerKycService.apply());
        setPrompt(null);
        openKyc();
        return;
      }
      const target = prompt === 'TO_PROVIDER' ? UserRole.PROVIDER : prompt === 'TO_TECHNICIAN' ? UserRole.TECHNICIAN : UserRole.CUSTOMER;
      const me = await authService.switchProfile(target);
      setPrompt(null);
      // Every list and screen belongs to the side just left: start them all again on the new side.
      await queryClient.invalidateQueries();
      onSwitched(me);
      toast.success(me.role === UserRole.PROVIDER ? 'প্রোভাইডার অ্যাকাউন্টে আছেন।' : me.role === UserRole.TECHNICIAN ? 'টেকনিশিয়ান অ্যাকাউন্টে আছেন।' : 'কাস্টমার অ্যাকাউন্টে আছেন।');
    } catch (error) {
      toast.error(apiError(error, 'সুইচ করা যায়নি।'));
    } finally {
      setIsBusy(false);
    }
  };

  return { prompt, isBusy, options, start, choose, confirm, cancel: () => setPrompt(null) };
}
