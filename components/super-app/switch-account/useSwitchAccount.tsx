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

/** One line of the Switch Account menu: a side to move to, or the verification that opens a new one. */
export interface SwitchOption {
  /** The side to switch to; BECOME_PARTNER opens the verification form instead. */
  target: UserRole | 'BECOME_PARTNER';
  label: string;
}

const SIDE_LABEL: Record<UserRole.CLIENT | UserRole.PARTNER | UserRole.SPECIALIST, string> = {
  [UserRole.CLIENT]: 'Switch to Client',
  [UserRole.PARTNER]: 'Switch to Partner',
  [UserRole.SPECIALIST]: 'Switch to Specialist',
};

const apiError = (error: unknown, fallback: string) => {
  const message = (error as { response?: { data?: { message?: string | string[] } } })?.response?.data?.message;
  return (Array.isArray(message) ? message[0] : message) || fallback;
};

const isNotFound = (error: unknown) => (error as { response?: { status?: number } })?.response?.status === 404;

/*
 * Switch Account.
 *
 * The press asks the server first (`getMe`), because the server is what knows which sides this number really has:
 * `availableRoles` holds SPECIALIST when a specialist profile exists, and PARTNER once the KYC is approved. So an
 * approval from a minute ago is seen at once, and nothing is decided from a stale screen.
 *
 * Then (owner, 2026-12-29):
 * - no specialist side: client and partner are the two halves of one number, so the press just moves to the other
 *   one. No menu, no question. With no partner side yet it opens the verification instead;
 * - with a specialist side: three places to be, so the button drops a small menu under itself and the person
 *   picks. Nothing moves until they do.
 *
 * The menu's lines, always in this order so their place is learned: Client, Partner ("Become a Partner" when there
 * is no partner side yet, which opens the verification), Specialist. A specialist side is never offered as
 * something to start here: it takes an application and a partner's team.
 *
 * Staff have no Switch Account button at all.
 */
export function useSwitchAccount({ user, onSwitched }: { user: User | null; onSwitched: (me: User) => void }) {
  const t = useT();
  const queryClient = useQueryClient();
  const [isBusy, setIsBusy] = useState(false);
  /** The menu's lines while it is open; null when it is closed. */
  const [options, setOptions] = useState<SwitchOption[] | null>(null);

  const openKyc = () => useOrderPanelStore.getState().open(null, 'partnerKyc');

  /** Move to the other side and start the whole app again there. */
  const switchTo = async (role: UserRole) => {
    const me = await authService.switchProfile(role);
    setOptions(null);
    // Every list and screen belongs to the side just left: start them all again on the new side.
    await queryClient.invalidateQueries();
    onSwitched(me);
    toast.success(me.role === UserRole.PARTNER ? t('You are in the partner account.') : me.role === UserRole.SPECIALIST ? t('You are in the specialist account.') : t('You are in the client account.'));
  };

  /** The verification form: where their application already stands, or a fresh one. */
  const openPartnerKyc = async (me: User) => {
    const applied = await partnerKycService.getMine().catch((error: unknown) => (isNotFound(error) ? null : Promise.reject(error)));
    // The form opens as Home & Field; which kind they really are is chosen inside it, at step 3.
    setOptions(null);
    queryClient.setQueryData(myKycQueryKey(me.id), applied?.kyc ? applied : await partnerKycService.apply());
    openKyc();
  };

  const start = async () => {
    if (!user || isBusy) return;
    setIsBusy(true);
    try {
      const me = await authService.getMe();
      const sides = me.availableRoles?.length ? me.availableRoles : [me.role];
      const hasSpecialistSide = sides.includes(UserRole.SPECIALIST);
      const partnerLine: SwitchOption = sides.includes(UserRole.PARTNER)
        ? { target: UserRole.PARTNER, label: SIDE_LABEL[UserRole.PARTNER] }
        : { target: 'BECOME_PARTNER', label: 'Become a Partner' };

      // Client and partner alone: one other side, so go there. No menu for a choice that does not exist.
      if (!hasSpecialistSide) {
        if (me.role === UserRole.CLIENT) {
          if (partnerLine.target === 'BECOME_PARTNER') return await openPartnerKyc(me);
          return await switchTo(UserRole.PARTNER);
        }
        return await switchTo(UserRole.CLIENT);
      }

      const lines: SwitchOption[] = [];
      if (me.role !== UserRole.CLIENT) lines.push({ target: UserRole.CLIENT, label: SIDE_LABEL[UserRole.CLIENT] });
      if (me.role !== UserRole.PARTNER) lines.push(partnerLine);
      if (me.role !== UserRole.SPECIALIST) lines.push({ target: UserRole.SPECIALIST, label: SIDE_LABEL[UserRole.SPECIALIST] });
      setOptions(lines);
    } catch (error) {
      toast.error(apiError(error, translate('The switch is not possible right now, try again shortly.')));
    } finally {
      setIsBusy(false);
    }
  };

  /** A line of the menu: asks the server again (an approval may have just happened), then goes. */
  const choose = async (option: SwitchOption) => {
    if (!user || isBusy) return;
    setIsBusy(true);
    try {
      if (option.target === 'BECOME_PARTNER') return await openPartnerKyc(await authService.getMe());
      await switchTo(option.target);
    } catch (error) {
      toast.error(apiError(error, translate('The switch is not possible right now, try again shortly.')));
    } finally {
      setIsBusy(false);
    }
  };

  return { isBusy, options, start, choose, close: () => setOptions(null) };
}
