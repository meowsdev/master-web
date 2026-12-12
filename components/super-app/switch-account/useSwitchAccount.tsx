'use client';

import { useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { authService } from '@/services/auth.service';
import { providerKycService } from '@/services/provider-kyc.service';
import { useOrderPanelStore } from '@/store/useOrderPanelStore';
import { User, UserRole } from '@/types/auth.types';
import type { ServiceKind } from '@/types/catalog.types';
import { myKycQueryKey } from '../kyc/ProviderKycPanel';

/** What the Switch Account dialog is asking. CHOOSE: which side (a technician has three). */
export type SwitchPrompt = 'BECOME_PROVIDER' | 'TO_PROVIDER' | 'TO_CUSTOMER' | 'TO_TECHNICIAN' | 'CHOOSE';

/** One choice of the Switch Account menu, shown as a dropdown under the button. */
export interface SwitchOption {
  role: UserRole;
  label: string;
  /**
   * Only on "become a provider" choices (docs/digital-service.md): which kind of provider this choice signs them
   * up as. Picking one opens the verification form for that kind straight away.
   */
  kind?: ServiceKind;
}

const OPTION_LABEL: Partial<Record<UserRole, string>> = {
  [UserRole.PROVIDER]: 'Switch to Provider',
  [UserRole.CUSTOMER]: 'Switch to Customer',
  [UserRole.TECHNICIAN]: 'Switch to Technician',
};

/** No provider side yet: the two kinds of provider they may become (docs/digital-service.md). */
const BECOME_PROVIDER_OPTIONS: SwitchOption[] = [
  { role: UserRole.PROVIDER, kind: 'HOME', label: 'Home & Field প্রোভাইডার হন' },
  { role: UserRole.PROVIDER, kind: 'DIGITAL', label: 'Digital প্রোভাইডার হন' },
];

/** The dropdown's React key: the two provider choices share a role, so the kind is part of it. */
export const switchOptionKey = (option: SwitchOption) => `${option.role}:${option.kind ?? ''}`;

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

  /*
   * The dropdown under Switch Account. Every side they already have is one line; the provider side, when they do
   * not have one yet, is two lines instead — the two kinds of provider (owner, 2026-12-12). Picking a kind opens
   * the verification form for that kind, with no question in between.
   */
  const hasThreeSides = user?.role === UserRole.TECHNICIAN || Boolean(user?.availableRoles?.includes(UserRole.TECHNICIAN));
  const hasProviderSide = Boolean(user?.availableRoles?.includes(UserRole.PROVIDER));
  const options: SwitchOption[] | null = (() => {
    if (!user) return null;
    const sides: SwitchOption[] = [];
    if (user.role !== UserRole.PROVIDER) {
      if (hasProviderSide) sides.push({ role: UserRole.PROVIDER, label: OPTION_LABEL[UserRole.PROVIDER]! });
      else sides.push(...BECOME_PROVIDER_OPTIONS);
    }
    if (user.role !== UserRole.CUSTOMER) sides.push({ role: UserRole.CUSTOMER, label: OPTION_LABEL[UserRole.CUSTOMER]! });
    if (user.role !== UserRole.TECHNICIAN && hasThreeSides) sides.push({ role: UserRole.TECHNICIAN, label: OPTION_LABEL[UserRole.TECHNICIAN]! });
    // A provider with only the customer side has nothing to choose: the one question is asked as before.
    return sides.length > 1 ? sides : null;
  })();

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

  /*
   * "Home & Field প্রোভাইডার হন" / "Digital প্রোভাইডার হন": nothing is asked, the verification form opens on that
   * path. Already a provider: the switch question instead. A form already sent: where it stands.
   */
  const becomeProvider = async (me: User, kind: ServiceKind) => {
    if (me.availableRoles?.includes(UserRole.PROVIDER)) return setPrompt('TO_PROVIDER');
    const existing = await providerKycService.getMine().catch((error: unknown) => (isNotFound(error) ? null : Promise.reject(error)));
    if (existing?.kyc) {
      queryClient.setQueryData(myKycQueryKey(me.id), existing);
      openKyc();
      return;
    }
    queryClient.setQueryData(myKycQueryKey(me.id), await providerKycService.apply(kind));
    openKyc();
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
  const choose = async ({ role, kind }: SwitchOption) => {
    if (!user || isBusy) return;
    setIsBusy(true);
    try {
      const me = await authService.getMe();
      if (kind) await becomeProvider(me, kind);
      else if (role === UserRole.PROVIDER) await towardProvider(me);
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
        // The fallback path (no dropdown): Home & Field, as it always was. The dropdown's two choices go
        // through becomeProvider instead and carry their own kind.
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
