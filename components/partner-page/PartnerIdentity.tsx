import { ProfilePhoto } from '@/components/modals/profile/ProfileView';
import { LEVEL_LABEL } from '@/components/super-app/partner/earnings/earnings-format';
import { MemberVerifyTick } from '@/components/super-app/MemberVerifyTick';
import type { PartnerPage } from '@/services/partner-page.service';
import { PartnerStars } from './PartnerStars';

/** Who this is: the photo, the name with its tick, whether they are taking work, and what they wrote. */
export function PartnerIdentity({ profile }: { profile: PartnerPage }) {
  const shownName = profile.companyName || profile.name || profile.username || 'Partner';

  return (
    <section className="flex flex-col items-center gap-[12px] text-center">
      <ProfilePhoto photoUrl={profile.profilePhoto} />
      <div className="flex flex-col items-center gap-[6px]">
        <h1 className="flex items-center gap-[6px] text-[30px] font-bold leading-tight tracking-[-0.8px] text-ink">
          {shownName}
          <MemberVerifyTick isVerified={profile.isVerified} isPayVerified={profile.isPayVerified} />
        </h1>
        {/*
          * The level badge (owner, 2026-12-31). `chip-soft` and not the gradient: it is something they *are*,
          * not something to press, and the page spends its one loud thing on the message button.
          */}
        <span className="chip-soft rounded-[10px] px-[12px] py-[4px] text-[13px] font-semibold text-ink">
          {LEVEL_LABEL[profile.level]}
        </span>

        {profile.rating > 0 ? (
          <div className="flex items-center gap-[8px]">
            <PartnerStars rating={profile.rating} label={`${profile.rating} out of 5`} />
            <span className="text-[13px] font-normal leading-relaxed text-muted">
              {profile.rating.toFixed(1)} · {profile.reviewCount} reviews
            </span>
          </div>
        ) : (
          <span className="text-[13px] font-normal leading-relaxed text-muted">New on supeer.app</span>
        )}
        {/*
          * Whether an answer comes now or waits (owner, 2026-12-31). Said in words here rather than only as a
          * dot: on a page somebody landed on from a shared link there is room to say it plainly.
          */}
        <span className="flex items-center gap-[6px] text-[13px] font-normal leading-relaxed text-muted">
          <span
            aria-hidden
            className={`size-[8px] shrink-0 rounded-full ${profile.isOnline ? 'bg-primary' : 'bg-faint'}`}
          />
          {profile.isOnline ? 'Active now' : 'Away — they will see your message later'}
        </span>
      </div>
      {profile.bio && (
        <p className="max-w-[560px] text-[15px] font-semibold leading-snug tracking-[-0.2px] text-ink">{profile.bio}</p>
      )}
    </section>
  );
}
