'use client';

import { useState } from 'react';
import { translate, useT } from '@/lib/i18n';
import { useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { authService } from '@/services/auth.service';
import { partnerKycService } from '@/services/partner-kyc.service';
import { useOrderPanelStore } from '@/store/useOrderPanelStore';
import { User, UserRole } from '@/types/auth.types';
import { myKycQueryKey } from '../kyc/kyc-draft';

/** What the Switch Account dialog is asking. CHOOSE: which side (a specialist has three). */
export type SwitchPrompt = 'BECOME_PARTNER' | 'TO_PARTNER' | 'TO_CLIENT' | 'TO_SPECIALIST' | 'CHOOSE';

/** One choice of the Switch Account menu, shown as a dropdown under the button. */
export interface SwitchOption {
  role: UserRole;
  label: string;
}

const OPTION_LABEL: Partial<Record<UserRole, string>> = {
  [UserRole.PARTNER]: 'Switch to Partner',
  [UserRole.CLIENT]: 'Switch to Client',
  [UserRole.SPECIALIST]: 'Switch to Specialist',
};

/**
 * No partner side yet: one choice (owner, 2026-12-17). Which kind of partner they are — Home & Field or Digital —
 * is asked inside the verification form itself, at the step where the two part ways (docs/digital-service.md).
 */
const BECOME_PARTNER_OPTION: SwitchOption = { role: UserRole.PARTNER, label: 'Become a Partner' };

/** The dropdown's React key. */
export const switchOptionKey = (option: SwitchOption) => option.role;

const apiError = (error: unknown, fallback: string) => {
  const message = (error as { response?: { data?: { message?: string | string[] } } })?.response?.data?.message;
  return (Array.isArray(message) ? message[0] : message) || fallback;
};

const isNotFound = (error: unknown) => (error as { response?: { status?: number } })?.response?.status === 404;

/*
 * Switch Account for one number with two sides. A client who is a verified partner too is asked to switch to
 * partner; one who is not is asked whether they want to become one (Yes opens the KYC; one already sent opens
 * straight to where it stands). A partner is asked to switch to client. Every press asks the server first, so an
 * approval that just happened is seen at once. A specialist has three sides (specialist, client, partner after a
 * KYC) and picks from a menu (`options` / `choose`). Staff have no Switch Account button at all.
 */
export function useSwitchAccount({ user, onSwitched }: { user: User | null; onSwitched: (me: User) => void }) {
  const t = useT();
  const queryClient = useQueryClient();
  const [prompt, setPrompt] = useState<SwitchPrompt | null>(null);
  const [isBusy, setIsBusy] = useState(false);

  const openKyc = () => useOrderPanelStore.getState().open(null, 'partnerKyc');

  /*
   * The dropdown under Switch Account: one line per side, "Become a Partner" when there is no partner side yet.
   */
  const hasThreeSides = user?.role === UserRole.SPECIALIST || Boolean(user?.availableRoles?.includes(UserRole.SPECIALIST));
  const hasPartnerSide = Boolean(user?.availableRoles?.includes(UserRole.PARTNER));
  const options: SwitchOption[] | null = (() => {
    if (!user) return null;
    const sides: SwitchOption[] = [];
    if (user.role !== UserRole.PARTNER) {
      if (hasPartnerSide) sides.push({ role: UserRole.PARTNER, label: OPTION_LABEL[UserRole.PARTNER]! });
      else sides.push(BECOME_PARTNER_OPTION);
    }
    if (user.role !== UserRole.CLIENT) sides.push({ role: UserRole.CLIENT, label: OPTION_LABEL[UserRole.CLIENT]! });
    if (user.role !== UserRole.SPECIALIST && hasThreeSides) sides.push({ role: UserRole.SPECIALIST, label: OPTION_LABEL[UserRole.SPECIALIST]! });
    // A partner with only the client side has nothing to choose: the one question is asked as before.
    return sides.length > 1 ? sides : null;
  })();

  /** Toward the partner side: switch when verified, else the KYC (where it stands, or "become a partner?"). */
  const towardPartner = async (me: User) => {
    if (me.availableRoles?.includes(UserRole.PARTNER)) return setPrompt('TO_PARTNER');
    // Already applied: show where the KYC stands instead of asking again.
    const kyc = await partnerKycService.getMine().catch((error: unknown) => (isNotFound(error) ? null : Promise.reject(error)));
    if (kyc?.kyc) {
      queryClient.setQueryData(myKycQueryKey(me.id), kyc);
      openKyc();
    } else setPrompt('BECOME_PARTNER');
  };

  const start = async () => {
    if (!user || isBusy) return;
    if (options) return setPrompt('CHOOSE');
    setIsBusy(true);
    try {
      const me = await authService.getMe();
      if (me.role === UserRole.PARTNER) setPrompt('TO_CLIENT');
      else if (me.role === UserRole.CLIENT) await towardPartner(me);
    } catch (error) {
      toast.error(apiError(error, translate('The switch is not possible right now, try again shortly.')));
    } finally {
      setIsBusy(false);
    }
  };

  /** A choice from the menu: asks the server first (an approval may have just happened), then the one question. */
  const choose = async ({ role }: SwitchOption) => {
    if (!user || isBusy) return;
    setIsBusy(true);
    try {
      const me = await authService.getMe();
      if (role === UserRole.PARTNER) await towardPartner(me);
      else setPrompt(role === UserRole.SPECIALIST ? 'TO_SPECIALIST' : 'TO_CLIENT');
    } catch (error) {
      toast.error(apiError(error, translate('The switch is not possible right now, try again shortly.')));
    } finally {
      setIsBusy(false);
    }
  };

  const confirm = async () => {
    if (!user || !prompt || prompt === 'CHOOSE') return;
    setIsBusy(true);
    try {
      if (prompt === 'BECOME_PARTNER') {
        // The form opens as Home & Field; which kind they really are is chosen inside it, at step 3.
        queryClient.setQueryData(myKycQueryKey(user.id), await partnerKycService.apply());
        setPrompt(null);
        openKyc();
        return;
      }
      const target = prompt === 'TO_PARTNER' ? UserRole.PARTNER : prompt === 'TO_SPECIALIST' ? UserRole.SPECIALIST : UserRole.CLIENT;
      const me = await authService.switchProfile(target);
      setPrompt(null);
      // Every list and screen belongs to the side just left: start them all again on the new side.
      await queryClient.invalidateQueries();
      onSwitched(me);
      toast.success(me.role === UserRole.PARTNER ? 'You are in the partner account.' : me.role === UserRole.SPECIALIST ? t('You are in the specialist account.') : t('You are in the client account.'));
    } catch (error) {
      toast.error(apiError(error, translate('The switch did not work.')));
    } finally {
      setIsBusy(false);
    }
  };

  return { prompt, isBusy, options, start, choose, confirm, cancel: () => setPrompt(null) };
}
