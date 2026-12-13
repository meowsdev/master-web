'use client';

import { useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { authService } from '@/services/auth.service';
import { partnerKycService } from '@/services/partner-kyc.service';
import { useOrderPanelStore } from '@/store/useOrderPanelStore';
import { User, UserRole } from '@/types/auth.types';
import type { ServiceKind } from '@/types/catalog.types';
import { myKycQueryKey } from '../kyc/PartnerKycPanel';

/** What the Switch Account dialog is asking. CHOOSE: which side (a specialist has three). */
export type SwitchPrompt = 'BECOME_PARTNER' | 'TO_PARTNER' | 'TO_CLIENT' | 'TO_SPECIALIST' | 'CHOOSE';

/** One choice of the Switch Account menu, shown as a dropdown under the button. */
export interface SwitchOption {
  role: UserRole;
  label: string;
  /**
   * Only on "become a partner" choices (docs/digital-service.md): which kind of partner this choice signs them
   * up as. Picking one opens the verification form for that kind straight away.
   */
  kind?: ServiceKind;
}

const OPTION_LABEL: Partial<Record<UserRole, string>> = {
  [UserRole.PARTNER]: 'Switch to Partner',
  [UserRole.CLIENT]: 'Switch to Client',
  [UserRole.SPECIALIST]: 'Switch to Specialist',
};

/** No partner side yet: the two kinds of partner they may become (docs/digital-service.md). */
const BECOME_PARTNER_OPTIONS: SwitchOption[] = [
<<<<<<< Updated upstream
  { role: UserRole.PARTNER, kind: 'HOME', label: 'Home & Field পার্টনার হন' },
  { role: UserRole.PARTNER, kind: 'DIGITAL', label: 'Digital পার্টনার হন' },
=======
  { role: UserRole.PARTNER, kind: 'HOME', label: 'Become a Home & Field partner' },
  { role: UserRole.PARTNER, kind: 'DIGITAL', label: 'Become a Digital partner' },
>>>>>>> Stashed changes
];

/** The dropdown's React key: the two partner choices share a role, so the kind is part of it. */
export const switchOptionKey = (option: SwitchOption) => `${option.role}:${option.kind ?? ''}`;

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
  const queryClient = useQueryClient();
  const [prompt, setPrompt] = useState<SwitchPrompt | null>(null);
  const [isBusy, setIsBusy] = useState(false);

  const openKyc = () => useOrderPanelStore.getState().open(null, 'partnerKyc');

  /*
   * The dropdown under Switch Account. Every side they already have is one line; the partner side, when they do
   * not have one yet, is two lines instead — the two kinds of partner (owner, 2026-12-12). Picking a kind opens
   * the verification form for that kind, with no question in between.
   */
  const hasThreeSides = user?.role === UserRole.SPECIALIST || Boolean(user?.availableRoles?.includes(UserRole.SPECIALIST));
  const hasPartnerSide = Boolean(user?.availableRoles?.includes(UserRole.PARTNER));
  const options: SwitchOption[] | null = (() => {
    if (!user) return null;
    const sides: SwitchOption[] = [];
    if (user.role !== UserRole.PARTNER) {
      if (hasPartnerSide) sides.push({ role: UserRole.PARTNER, label: OPTION_LABEL[UserRole.PARTNER]! });
      else sides.push(...BECOME_PARTNER_OPTIONS);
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

  /*
<<<<<<< Updated upstream
   * "Home & Field পার্টনার হন" / "Digital পার্টনার হন": nothing is asked, the verification form opens on that
=======
   * "Become a Home & Field partner" / "Become a Digital partner": nothing is asked, the verification form opens on that
>>>>>>> Stashed changes
   * path. Already a partner: the switch question instead. A form already sent: where it stands.
   */
  const becomePartner = async (me: User, kind: ServiceKind) => {
    if (me.availableRoles?.includes(UserRole.PARTNER)) return setPrompt('TO_PARTNER');
    const existing = await partnerKycService.getMine().catch((error: unknown) => (isNotFound(error) ? null : Promise.reject(error)));
    if (existing?.kyc) {
      queryClient.setQueryData(myKycQueryKey(me.id), existing);
      openKyc();
      return;
    }
    queryClient.setQueryData(myKycQueryKey(me.id), await partnerKycService.apply(kind));
    openKyc();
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
      toast.error(apiError(error, 'The switch is not possible right now, try again shortly.'));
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
      if (kind) await becomePartner(me, kind);
      else if (role === UserRole.PARTNER) await towardPartner(me);
      else setPrompt(role === UserRole.SPECIALIST ? 'TO_SPECIALIST' : 'TO_CLIENT');
    } catch (error) {
      toast.error(apiError(error, 'The switch is not possible right now, try again shortly.'));
    } finally {
      setIsBusy(false);
    }
  };

  const confirm = async () => {
    if (!user || !prompt || prompt === 'CHOOSE') return;
    setIsBusy(true);
    try {
      if (prompt === 'BECOME_PARTNER') {
        // The fallback path (no dropdown): Home & Field, as it always was. The dropdown's two choices go
        // through becomePartner instead and carry their own kind.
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
<<<<<<< Updated upstream
      toast.success(me.role === UserRole.PARTNER ? 'পার্টনার অ্যাকাউন্টে আছেন।' : me.role === UserRole.SPECIALIST ? 'স্পেশালিস্ট অ্যাকাউন্টে আছেন।' : 'ক্লায়েন্ট অ্যাকাউন্টে আছেন।');
=======
      toast.success(me.role === UserRole.PARTNER ? 'You are in the partner account.' : me.role === UserRole.SPECIALIST ? 'You are in the specialist account.' : 'You are in the client account.');
>>>>>>> Stashed changes
    } catch (error) {
      toast.error(apiError(error, 'The switch did not work.'));
    } finally {
      setIsBusy(false);
    }
  };

  return { prompt, isBusy, options, start, choose, confirm, cancel: () => setPrompt(null) };
}
