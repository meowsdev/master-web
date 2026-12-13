'use client';

import { useEffect } from 'react';
import { avatarTone } from '@/lib/avatar-tone';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { getChatSocket } from '@/lib/socket';
import { formatTaka } from '@/components/modals/place-order/format-taka';
import { usePartnerWallet } from '@/hooks/usePartnerWallet';
import { useDueCashAnsweredSocket } from '@/hooks/useDueCash';
import { User } from '@/types/auth.types';
import { MyRatingButton } from '../reviews/MyRatingButton';
import { ProfileTrigger } from '../ProfileTrigger';
import { partnerPlusMenu } from '../NavigationRail';
import { PlusMenuButton } from '../PlusMenuButton';
import { useEarningsPanelStore } from '@/store/useEarningsPanelStore';
import { PermanentTag } from '../PermanentTag';
import { LevelPill } from './earnings/LevelTab';
import { partnerWalletService } from '@/services/partner-wallet.service';
import type { PartnerLevel } from '@/types/partner-earnings.types';

/*
 * The partner's header in the sidebar: photo, name, rating, and what they owe the platform.
 * One spot on the right holds either Pay Now (while something is due: no new orders until it is paid)
 * or the red + that starts a New order / Quotation (nothing due). While Pay Now shows, the + is on the rail above the
 * profile picture (PartnerRailPlus), so a partner with a due can still create an order (owner, 2026-12-09).
 */
export function PartnerProfileHeader({ user }: { user: User }) {
  const { dueAmount, walletBalance, isLoaded: isWalletLoaded } = usePartnerWallet(user.id);
  // A counselor accepted or rejected their cash due payment: a popup, and the wallet reads again.
  useDueCashAnsweredSocket(user.id);
  // Pay Now opens "Earnings and level" on the right, where the due is paid (owner, 2026-12-09; it used to be a pop-up).
  const openEarnings = useEarningsPanelStore((state) => state.open);
  const queryClient = useQueryClient();

  // Staff (or the daily run) reminded this partner to clear their due: show it at once, with Pay Now.
  // The same words wait in their Support chat, so nothing is lost when the app was closed.
  useEffect(() => {
    const socket = getChatSocket();
    if (!socket) return;
    const handleReminder = (info: { message?: string }) => {
      void queryClient.invalidateQueries({ queryKey: ['partner-wallet', user.id] });
      void queryClient.invalidateQueries({ queryKey: ['support-mine'] });
      toast.warning(info.message ?? 'Please pay what you owe', {
        duration: 20000,
        action: { label: 'Pay Now', onClick: () => openEarnings('EARNINGS') },
      });
    };
    socket.on('dueReminder', handleReminder);
    return () => {
      socket.off('dueReminder', handleReminder);
    };
  }, [queryClient, user.id, openEarnings]);
  const hasDue = dueAmount > 0;
  const rating = Number(user.partnerProfile?.rating) || 0;
  // Their level, shared with the Level page's cache. Read rarely here (the level changes monthly or when an admin sets
  // it), since working it out is heavy; on any error the level from the login answer shows.
  const { data: levelPage } = useQuery({
    queryKey: ['partner-level', user.id],
    queryFn: partnerWalletService.getLevel,
    staleTime: 10 * 60_000,
    retry: false,
  });
  const level = levelPage?.level ?? ((user.partnerProfile?.level as PartnerLevel | null | undefined) || 'LEVEL_0');

  return (
    <div className="flex items-center justify-between gap-[20px]">
      <div className="flex min-w-0 items-center gap-[10px]">
        <ProfileTrigger className="shrink-0">
          {user.profilePhoto ? (
            // eslint-disable-next-line @next/next/no-img-element -- photo URLs come from arbitrary upload hosts
            <img src={user.profilePhoto} alt="" className="size-[44px] shrink-0 rounded-full object-cover" />
          ) : (
            <span className={`flex size-[44px] shrink-0 items-center justify-center rounded-full text-[18px] font-semibold ${avatarTone(user.id)}`}>
              {(user.name || '?').charAt(0).toUpperCase()}
            </span>
          )}
        </ProfileTrigger>
        <div className="flex min-w-0 flex-col">
<<<<<<< Updated upstream
          {/* One line: name, rating (opens "আমার রিভিউ"), and their level as clients see it. */}
=======
          {/* One line: name, rating (opens "My reviews"), and their level as clients see it. */}
>>>>>>> Stashed changes
          <div className="flex min-w-0 items-center gap-[6px]">
            <ProfileTrigger className="min-w-0 truncate text-[15px] font-semibold leading-[20px] tracking-[-0.3px] text-ink">{user.name || 'My account'}</ProfileTrigger>
            <MyRatingButton userId={user.id} role="PARTNER" storedRating={rating} />
            <LevelPill level={level} small />
            {user.partnerProfile?.isCompanyEmployee === true && <PermanentTag small />}
          </div>
          {/* Below: their balance with the platform, a white pill with black text: what they owe (৳200 Due) or will get (৳200 Balance). */}
          {isWalletLoaded && (
            <span className="mt-[3px] flex w-fit shrink-0 items-center gap-[5px] rounded-[8px] bg-white px-[8px] py-[1px] text-[14px] font-semibold leading-[20px] text-ink" title={hasDue ? 'The platform is owed this by you' : 'You are owed this by the platform'}>
              {formatTaka(hasDue ? dueAmount : walletBalance)}
              <span className="rounded-full border border-ink/40 px-[6px] text-[11px] leading-[15px]">{hasDue ? 'Due' : 'Balance'}</span>
            </span>
          )}
        </div>
      </div>

      <div className="flex shrink-0 items-center gap-[6px]">
        {/* Earnings and level, and My team, live on the rail: the left column on wide screens, the bottom bar on phones. */}
        {/* Same spot, one of two: Pay Now while a due is open (no new orders until it is paid), else the red +.
            Nothing until the wallet has answered, so a partner with a due never sees the + flash first. */}
        {isWalletLoaded && (hasDue ? (
          <button
            type="button"
            onClick={() => openEarnings('EARNINGS')}
            className="btn-solid-ink shrink-0 cursor-pointer rounded-[10px] bg-ink px-[16px] py-[10px] text-[14px] font-semibold text-white"
          >
            Pay Now
          </button>
        ) : (
          <PlusMenuButton items={partnerPlusMenu()} label="New order or quotation" tone="warm" />
        ))}
      </div>

    </div>
  );
}
