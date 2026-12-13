'use client';

import { avatarTone } from '@/lib/avatar-tone';
import { newOrderMenu } from '@/lib/new-order-menu';
import { User } from '@/types/auth.types';
import { PlusMenuButton } from '../PlusMenuButton';
import { ProfileTrigger } from '../ProfileTrigger';
import { MyRatingButton } from '../reviews/MyRatingButton';

/*
 * A specialist's header in the sidebar: photo, name, their rating button and the Specialist badge, with the
 * new-order + on the right. One component, used by every one of their tabs (orders, the bell), so the header never
 * changes from tab to tab (owner, 2026-12-10).
 */
export function SpecialistProfileHeader({ user }: { user: User }) {
  return (
    <div className="flex items-center justify-between gap-[10px]">
      <div className="flex min-w-0 items-center gap-[10px]">
        <ProfileTrigger className="shrink-0">
          {user.profilePhoto ? (
            // eslint-disable-next-line @next/next/no-img-element -- photo URLs come from arbitrary upload hosts
            <img src={user.profilePhoto} alt="" className="size-[44px] shrink-0 rounded-full object-cover" />
          ) : (
            <span className={`flex size-[44px] shrink-0 items-center justify-center rounded-full text-[18px] font-semibold ${avatarTone(user.id)}`}>{(user.name || '?').charAt(0).toUpperCase()}</span>
          )}
        </ProfileTrigger>
        <div className="flex min-w-0 flex-col">
          <div className="flex items-center gap-[8px]">
            <ProfileTrigger className="min-w-0 truncate text-[15px] font-semibold tracking-[-0.3px] text-ink">{user.name || 'My account'}</ProfileTrigger>
<<<<<<< Updated upstream
            {/* Opens "আমার রিভিউ": what clients said about the jobs this specialist did. */}
=======
            {/* Opens "My reviews": what clients said about the jobs this specialist did. */}
>>>>>>> Stashed changes
            <MyRatingButton userId={user.id} role="SPECIALIST" />
          </div>
          {/* Name and role only: the phone number is not shown in the specialist's header. */}
          <span className="mt-[2px] w-fit rounded-full bg-ink px-[8px] py-[1px] text-[11px] font-semibold text-white">Specialist</span>
        </div>
      </div>
      {/* The client's new-order + (same place, same look), offering New order or Quotation (owner, 2026-12-10). */}
      <PlusMenuButton items={newOrderMenu('partnerOrder', true)} label="New order or quotation" tone="warm" />
    </div>
  );
}
