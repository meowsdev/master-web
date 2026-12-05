'use client';

import { useEffect, useState } from 'react';
import { avatarTone } from '@/lib/avatar-tone';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { getChatSocket } from '@/lib/socket';
import { formatTaka } from '@/components/modals/place-order/format-taka';
import { useProviderWallet } from '@/hooks/useProviderWallet';
import { User } from '@/types/auth.types';
import { MyRatingButton } from '../reviews/MyRatingButton';
import { ProfileTrigger } from '../ProfileTrigger';
import { providerPlusMenu } from '../NavigationRail';
import { PlusMenuButton } from '../PlusMenuButton';
import { ProviderPayDueDialog } from './ProviderPayDueDialog';
import { TeamButton } from './team/TeamButton';
import { EarningsButton } from './earnings/EarningsButton';
import { LevelPill } from './earnings/LevelTab';
import { providerWalletService } from '@/services/provider-wallet.service';
import type { ProviderLevel } from '@/types/provider-earnings.types';

/*
 * The provider's header in the sidebar: photo, name, rating, and what they owe the platform.
 * One spot on the right holds either Pay Now (while something is due: no new orders until it is paid)
 * or the red + that starts a New order / Quotation (nothing due).
 */
export function ProviderProfileHeader({ user }: { user: User }) {
  const { dueAmount, walletBalance, isLoaded: isWalletLoaded, payDue } = useProviderWallet(user.id);
  const [isPayOpen, setIsPayOpen] = useState(false);
  const queryClient = useQueryClient();

  // Staff (or the daily run) reminded this provider to clear their due: show it at once, with Pay Now.
  // The same words wait in their Support chat, so nothing is lost when the app was closed.
  useEffect(() => {
    const socket = getChatSocket();
    if (!socket) return;
    const handleReminder = (info: { message?: string }) => {
      void queryClient.invalidateQueries({ queryKey: ['provider-wallet', user.id] });
      void queryClient.invalidateQueries({ queryKey: ['support-mine'] });
      toast.warning(info.message ?? 'আপনার বকেয়া পরিশোধ করুন', {
        duration: 20000,
        action: { label: 'Pay Now', onClick: () => setIsPayOpen(true) },
      });
    };
    socket.on('dueReminder', handleReminder);
    return () => {
      socket.off('dueReminder', handleReminder);
    };
  }, [queryClient, user.id]);
  const hasDue = dueAmount > 0;
  const rating = Number(user.providerProfile?.rating) || 0;
  // Their level, shared with the Level page's cache. Read rarely here (the level changes monthly or when an admin sets
  // it), since working it out is heavy; on any error the level from the login answer shows.
  const { data: levelPage } = useQuery({
    queryKey: ['provider-level', user.id],
    queryFn: providerWalletService.getLevel,
    staleTime: 10 * 60_000,
    retry: false,
  });
  const level = levelPage?.level ?? ((user.providerProfile?.level as ProviderLevel | null | undefined) || 'LEVEL_0');

  return (
    <div className="flex items-center justify-between gap-[8px]">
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
          <div className="flex items-center gap-[8px]">
            <ProfileTrigger className="min-w-0 truncate text-[15px] font-semibold tracking-[-0.3px] text-ink">{user.name || 'My account'}</ProfileTrigger>
            {/* Opens "আমার রিভিউ": what each customer said about this provider's work. */}
            <MyRatingButton userId={user.id} role="PROVIDER" storedRating={rating} />
          </div>
          <span className="flex min-w-0 items-center gap-[6px] text-[13px] font-semibold text-ink">
            {/* Their level, as customers see it on their profile. */}
            <LevelPill level={level} small />
            {/* Their balance with the platform: what they will get (৳200, green) or what they owe (-৳200, red, Due). */}
            {isWalletLoaded && (hasDue ? (
              <span className="flex shrink-0 items-center gap-[4px] text-[#d64545]" title="প্ল্যাটফর্ম আপনার কাছে পাবে">
                -{formatTaka(dueAmount)} <span className="rounded-full border border-[#d64545]/50 px-[5px] text-[10px]">Due</span>
              </span>
            ) : (
              <span className={`flex shrink-0 items-center gap-[4px] ${walletBalance > 0 ? 'text-primary' : 'text-muted'}`} title="প্ল্যাটফর্ম থেকে আপনি পাবেন">
                {formatTaka(walletBalance)} <span className={`rounded-full border px-[5px] text-[10px] ${walletBalance > 0 ? 'border-primary/50' : 'border-muted/40'}`}>Balance</span>
              </span>
            ))}
          </span>
        </div>
      </div>

      <div className="flex shrink-0 items-center gap-[6px]">
        {/* Phones only: the left rail (where "আমার টিম" lives on wide screens) is hidden there. */}
        <EarningsButton userId={user.id} variant="header" />
        <TeamButton userId={user.id} variant="header" />
        {/* Same spot, one of two: Pay Now while a due is open (no new orders until it is paid), else the red +.
            Nothing until the wallet has answered, so a provider with a due never sees the + flash first. */}
        {isWalletLoaded && (hasDue ? (
          <button
            type="button"
            onClick={() => setIsPayOpen(true)}
            className="shrink-0 cursor-pointer rounded-[10px] bg-ink px-[16px] py-[10px] text-[14px] font-semibold text-white"
          >
            Pay Now
          </button>
        ) : (
          <PlusMenuButton items={providerPlusMenu()} label="New order or quotation" tone="warm" />
        ))}
      </div>

      {isPayOpen && (
        <ProviderPayDueDialog
          dueAmount={dueAmount}
          isPaying={payDue.isPending}
          onPay={(method) => payDue.mutate(method, { onSuccess: () => setIsPayOpen(false) })}
          onClose={() => setIsPayOpen(false)}
        />
      )}
    </div>
  );
}
