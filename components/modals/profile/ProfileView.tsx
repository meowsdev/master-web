'use client';

import Image from 'next/image';
import { useRef, useState } from 'react';
import { HugeiconsIcon } from '@hugeicons/react';
import { CameraAdd01Icon } from '@hugeicons/core-free-icons';
import { AtSign, BadgeCheck, Check, Home, MapPin, User as UserIcon } from 'lucide-react';
import { Skeleton } from '@/components/ui/Skeleton';
import { formatTaka } from '@/components/modals/place-order/format-taka';
import { AuthField } from '@/components/modals/auth/AuthField';
import { PhoneNumberField } from '@/components/modals/auth/PhoneNumberField';
import { useMyReviews } from '@/components/super-app/reviews/MyRatingButton';
import { ReviewList } from '@/components/super-app/reviews/ReviewList';
import { useLocationOptions } from '@/hooks/useLocationOptions';
import { PartnerOfferingsView, SpecialistSkillsView } from '@/components/modals/profile/PartnerOfferingsView';
import { PartnerVerifiedDetails, ProfileLockedNotes } from '@/components/modals/profile/ProfileLockedDetails';
import { User, UserRole } from '@/types/auth.types';

import { LoadingState } from '@/components/ui/BrandLoader';
import { useT } from '@/lib/i18n';
/** Staff accounts have no orders or reviews, so their profile shows only the details. */
const ROLES_WITH_STATS: string[] = [UserRole.CLIENT, UserRole.PARTNER, UserRole.SPECIALIST];

/*
 * The 120px circle of the edit form: the photo, or the same grey camera circle. With onPick, hovering shows a
 * camera + mark (always shown on touch screens); pressing it opens the gallery / file chooser, and the chosen
 * picture is handed to onPick to upload and save straight away.
 */
export function ProfilePhoto({
  photoUrl,
  onPick,
  isUploading = false,
  label = 'Change profile photo',
  isLogo = false,
}: {
  photoUrl: string | null;
  onPick?: (file: File) => void;
  isUploading?: boolean;
  /** Read out for the picker; defaults to the profile photo. */
  label?: string;
  /**
   * A company logo rather than a person's photo: it changes the alt text and the default label, and it drops the
   * ring and the shadow, so the logo sits straight on the surface instead of in a white disc of its own
   * (owner, 2026-12-19). A photo keeps its hairline, which is what stops a light picture bleeding into white.
   */
  isLogo?: boolean;
}) {
  const t = useT();
  const fileInput = useRef<HTMLInputElement>(null);
  // A link that does not load (a deleted upload, a host that is down) must not leave the alt text sitting on the
  // page: it falls back to the same skeleton as a picture that was never uploaded.
  const [hasFailed, setHasFailed] = useState(false);
  const hasPicture = Boolean(photoUrl) && !hasFailed;
  const picture = photoUrl && !hasFailed ? (
    <Image
      src={photoUrl}
      alt={isLogo ? t('Company logo') : t('Profile photo')}
      width={120}
      height={120}
      unoptimized
      onError={() => setHasFailed(true)}
      className="size-full object-cover"
    />
  ) : (
    // No picture yet: a skeleton that keeps pulsing, never a stand-in camera (owner, 2026-12-17). Hovering still
    // shows the camera + mark over it, and pressing it opens the file chooser as before.
    <Skeleton className="size-full rounded-full" />
  );

  // Only being looked at (a company logo in Support, the landing, a profile): the picture if there is one, and
  // until then a skeleton that keeps pulsing like the name and tagline beside it — never a still grey circle and
  // never a stand-in icon (owner, 2026-12-17).
  if (!onPick) {
    return hasPicture ? (
      <div
        className={`flex size-[120px] shrink-0 items-center justify-center overflow-hidden rounded-full ${
          isLogo ? '' : 'border border-line bg-white shadow-[0_2px_10px_rgba(32,41,57,0.06)]'
        }`}
      >
        {picture}
      </div>
    ) : (
      <Skeleton className="size-[120px] shrink-0 rounded-full" />
    );
  }

  return (
    <>
      <button
        type="button"
        disabled={isUploading}
        onClick={() => fileInput.current?.click()}
        aria-label={label}
        className="group relative flex size-[120px] shrink-0 cursor-pointer items-center justify-center overflow-hidden rounded-full bg-surface disabled:cursor-wait"
      >
        {picture}
        <span
          className={`absolute inset-0 flex items-center justify-center bg-ink/45 text-white transition-opacity ${
            isUploading ? 'opacity-100' : 'opacity-0 group-hover:opacity-100 group-focus-visible:opacity-100 pointer-coarse:opacity-100 pointer-coarse:bg-ink/25'
          }`}
        >
          {isUploading ? <span className="text-[13px] font-semibold">{t('Uploading...')}</span> : <HugeiconsIcon icon={CameraAdd01Icon} size={34} strokeWidth={1.8} />}
        </span>
      </button>
      <input
        ref={fileInput}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        hidden
        onChange={(event) => {
          const file = event.target.files?.[0];
          event.target.value = '';
          if (file) onPick(file);
        }}
      />
    </>
  );
}

function Stat({ value, label }: { value: string; label: string }) {
  return (
    <div className="flex flex-col items-center gap-[4px] rounded-[12px] bg-surface px-[8px] py-[14px] text-center">
      <span className="text-[20px] font-semibold tracking-[-0.4px] text-ink">{value}</span>
      <span className="text-[12px] font-medium text-muted">{label}</span>
    </div>
  );
}

/*
 * The signed-in person's profile, read-only: the same fields as Edit Profile (so nothing looks different;
 * the edit icon sits on the photo), and below it what they have done here, the way a marketplace profile shows it: completed
 * orders, rating, money spent (client) or earned (partner, specialist), and the reviews about them.
 */
export function ProfileView({ user }: { user: User }) {
  const t = useT();
  const hasStats = ROLES_WITH_STATS.includes(user.role);
  const { districts, upazilas } = useLocationOptions(user.districtId ?? null);
  const districtName = districts.find((district) => district.id === user.districtId)?.name ?? '';
  const upazilaName = upazilas.find((upazila) => upazila.id === user.upazilaId)?.name ?? '';
  const savedAddress = user.addresses?.find((address) => address.isDefault)?.addressText ?? '';

  return (
    <>
      <div className="flex w-full flex-col items-center gap-[48px]">
        <AuthField icon={UserIcon} type="text" value={user.name ?? ''} placeholder={t('Full name')} readOnly />
        <AuthField icon={AtSign} type="text" value={user.username ?? ''} placeholder={t('Username')} readOnly />
        <PhoneNumberField value={user.mobileNumber} onChange={() => undefined} readOnly trailing={<Check className="size-[24px] shrink-0 text-primary" strokeWidth={1.5} />} />
        <AuthField icon={BadgeCheck} type="text" value={districtName} placeholder={t('District')} readOnly />
        <AuthField icon={MapPin} type="text" value={upazilaName} placeholder={t('Upazila')} readOnly />
        {/* Saved from the last order; the Place Order form starts with it. */}
        <AuthField icon={Home} type="text" value={savedAddress} placeholder={t('Detail Address')} readOnly />
      </div>

      {/* A partner sees what they offer and where, read-only; the edit icon on the photo opens the editable sections. */}
      {user.role === UserRole.PARTNER && <PartnerOfferingsView userId={user.id} />}
      {/* A specialist's skills were only ever asked for once, on the way in, and never shown again
          (owner, 2026-12-31): the same list, read-only, with the edit icon opening the picker. */}
      {user.role === UserRole.SPECIALIST && <SpecialistSkillsView userId={user.id} />}

      {/* A partner's verified details, which the form itself no longer holds once they are approved. */}
      {user.role === UserRole.PARTNER && <PartnerVerifiedDetails user={user} />}

      {hasStats && <ProfileStats user={user} />}

      {/* Last, quietly: what this account cannot change from here at all. */}
      <ProfileLockedNotes user={user} />
    </>
  );
}

function ProfileStats({ user }: { user: User }) {
  const t = useT();
  const { data, isLoading, isError } = useMyReviews(user.id);
  const isClient = user.role === UserRole.CLIENT;
  const amountLabel = isClient ? 'Total spent' : user.role === UserRole.SPECIALIST ? t('Total earned from work') : t('Total earned');

  return (
    <section className="flex w-full flex-col gap-[16px]">
      <h4 className="text-[16px] font-semibold tracking-[-0.32px] text-ink">{t('Activity')}</h4>
      {isLoading && <LoadingState />}
      {isError && <p className="text-[14px] font-medium text-[#d64545]">{t('The details could not be loaded.')}</p>}
      {data && (
        <>
          <div className="grid grid-cols-3 gap-[8px]">
            <Stat value={String(data.completedOrders)} label={t('Completed orders')} />
            <Stat value={data.rating > 0 ? `★ ${data.rating.toFixed(1)}` : 'New'} label={`Rating (${data.count})`} />
            <Stat value={formatTaka(data.totalAmount)} label={amountLabel} />
          </div>

          <h4 className="pt-[8px] text-[16px] font-semibold tracking-[-0.32px] text-ink">
            {isClient ? t('Reviews from partners') : t('Reviews from clients')}
          </h4>
          <ReviewList reviews={data.reviews} emptyText={t('No reviews yet')} />
        </>
      )}
    </section>
  );
}
