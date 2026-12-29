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

const apiError = (error: unknown, fallback: string) => {
  const message = (error as { response?: { data?: { message?: string | string[] } } })?.response?.data?.message;
  return (Array.isArray(message) ? message[0] : message) || fallback;
};

const isNotFound = (error: unknown) => (error as { response?: { status?: number } })?.response?.status === 404;

/*
 * Switch Account: one press, no question in between (owner, 2026-12-29).
 *
 * The press always asks the server first (`getMe`), because the server is what knows which sides this number
 * really has: `availableRoles` holds SPECIALIST when a specialist profile exists, and PARTNER once the KYC is
 * approved. So an approval that happened a minute ago is seen at once, and nothing is decided from a stale screen.
 *
 * Where the press goes (owner, 2026-12-29):
 * - in the partner or specialist account: to the client account;
 * - in the client account with a specialist profile: to the specialist account;
 * - in the client account without one: to the partner account when the KYC is approved, otherwise the
 *   verification form opens (where an application already stands, or a fresh one).
 *
 * Staff have no Switch Account button at all.
 */
export function useSwitchAccount({ user, onSwitched }: { user: User | null; onSwitched: (me: User) => void }) {
  const t = useT();
  const queryClient = useQueryClient();
  const [isBusy, setIsBusy] = useState(false);

  const openKyc = () => useOrderPanelStore.getState().open(null, 'partnerKyc');

  /** Move to the other side and start the whole app again there. */
  const switchTo = async (role: UserRole) => {
    const me = await authService.switchProfile(role);
    // Every list and screen belongs to the side just left: start them all again on the new side.
    await queryClient.invalidateQueries();
    onSwitched(me);
    toast.success(me.role === UserRole.PARTNER ? t('You are in the partner account.') : me.role === UserRole.SPECIALIST ? t('You are in the specialist account.') : t('You are in the client account.'));
  };

  /** The verification form: where their application already stands, or a fresh one. */
  const openPartnerKyc = async (me: User) => {
    const applied = await partnerKycService.getMine().catch((error: unknown) => (isNotFound(error) ? null : Promise.reject(error)));
    // The form opens as Home & Field; which kind they really are is chosen inside it, at step 3.
    queryClient.setQueryData(myKycQueryKey(me.id), applied?.kyc ? applied : await partnerKycService.apply());
    openKyc();
  };

  /** From the client account: the specialist side first when there is one, else the partner side. */
  const leaveClient = async (me: User) => {
    if (me.availableRoles?.includes(UserRole.SPECIALIST)) return switchTo(UserRole.SPECIALIST);
    if (me.availableRoles?.includes(UserRole.PARTNER)) return switchTo(UserRole.PARTNER);
    await openPartnerKyc(me);
  };

  const start = async () => {
    if (!user || isBusy) return;
    setIsBusy(true);
    try {
      const me = await authService.getMe();
      if (me.role === UserRole.CLIENT) await leaveClient(me);
      else await switchTo(UserRole.CLIENT);
    } catch (error) {
      toast.error(apiError(error, translate('The switch is not possible right now, try again shortly.')));
    } finally {
      setIsBusy(false);
    }
  };

  return { isBusy, start };
}
