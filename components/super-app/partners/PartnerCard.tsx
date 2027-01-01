'use client';

import { HugeiconsIcon } from '@hugeicons/react';
import { ArrowRight01Icon, CheckmarkCircle02Icon, StarIcon } from '@hugeicons/core-free-icons';
import { PersonAvatar } from '../PersonAvatar';
import { PresenceDot } from '../PresenceDot';
import { discoveredPartnerName, type DiscoveredPartner } from '@/services/services.service';
import { useT } from '@/lib/i18n';

/**
 * One partner in the directory: who they are, what they do, how they have been rated -- and nothing
 * private. The route behind this card is open to anyone, so it carries no number and no address.
 *
 * **The whole card opens their page, not a chat** (owner, 2027-01-01): a client reads who somebody is
 * before handing them work, and the page is where an order with their name on it starts.
 */
export function PartnerCard({
  partner,
  isSelected,
  onOpen,
}: {
  partner: DiscoveredPartner;
  isSelected: boolean;
  onOpen: () => void;
}) {
  const t = useT();
  const name = discoveredPartnerName(partner);
  const skills = partner.skills.map((skill) => skill.name).join(' · ');

  return (
    <button
      type="button"
      onClick={onOpen}
      className={`mb-[8px] flex w-full cursor-pointer items-center gap-[14px] rounded-[16px] border border-line bg-white px-[16px] py-[12px] text-left ${
        isSelected ? 'gradient-frame' : 'gradient-frame-hover'
      }`}
    >
      {/* The dot sits on the picture's corner, where every other presence dot in the app is (SupportAvatar). */}
      <span className="relative shrink-0">
        <PersonAvatar
          name={name}
          photoUrl={partner.profilePhoto}
          seed={partner.userId}
          sizeClass="size-[48px]"
          textClass="text-[18px]"
        />
        <span className="absolute bottom-0 right-0">
          <PresenceDot isOnline={partner.isOnline} />
        </span>
      </span>

      <div className="flex min-w-0 flex-1 flex-col gap-[2px]">
        <p className="truncate text-[15px] font-semibold tracking-[-0.2px] text-ink">{name}</p>
        {skills && <p className="truncate text-[13px] leading-relaxed text-muted">{skills}</p>}

        <div className="flex items-center gap-[12px] text-[12px] text-muted">
          <span className="flex items-center gap-[4px]">
            <HugeiconsIcon icon={StarIcon} size={13} />
            {/* A stored average of 0 is nobody having rated them, not a bad partner. */}
            {partner.rating > 0 ? partner.rating.toFixed(1) : t('New')}
          </span>
          {partner.completedOrders > 0 && (
            <span className="flex items-center gap-[4px]">
              <HugeiconsIcon icon={CheckmarkCircle02Icon} size={13} />
              {`${partner.completedOrders}+ ${t('Completed')}`}
            </span>
          )}
          {/* Almost every listed partner is available now, so the silence is the good news and only the
              exception is said — and quietly, because the dot above already carries "are they there". */}
          {!partner.isAvailable && <span>{t('Not taking work')}</span>}
        </div>
      </div>

      <HugeiconsIcon icon={ArrowRight01Icon} size={18} strokeWidth={2} className="shrink-0 text-muted" />
    </button>
  );
}
