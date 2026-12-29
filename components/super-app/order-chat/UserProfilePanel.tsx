'use client';

import { useMemo } from 'react';
import { useT } from '@/lib/i18n';
import { useQuery } from '@tanstack/react-query';
import { SidePanelShell } from '@/components/modals/SidePanelShell';
import { ProfilePhoto } from '@/components/modals/profile/ProfileView';
import { OfferedServicesView, ServiceAreasView } from '@/components/modals/profile/PartnerOfferingsView';
import { ReviewList } from '@/components/super-app/reviews/ReviewList';
import { useLocationOptions } from '@/hooks/useLocationOptions';
import { publicProfileService } from '@/services/public-profile.service';
import { LevelPill } from '@/components/super-app/partner/earnings/LevelTab';
import { MemberVerifyTick } from '@/components/super-app/MemberVerifyTick';
import { PresenceDot } from '@/components/super-app/PresenceDot';

import { LoadingState } from '@/components/ui/BrandLoader';
import { roleLabel } from '@/lib/role-labels';

function Stat({ value, label }: { value: string; label: string }) {
  const t = useT();

  return (
    <div className="flex flex-col items-center gap-[4px] rounded-[12px] bg-surface px-[8px] py-[14px] text-center">
      <span className="text-[20px] font-semibold tracking-[-0.4px] text-ink">{value}</span>
      <span className="text-[12px] font-medium text-muted">{t(label)}</span>
    </div>
  );
}

/*
 * WhatsApp's contact info: tapping a sender's name in a chat opens who they are on the right: photo, name, role,
 * where they live, rating, completed orders, the services they offer and where (partners), and their reviews.
 * The backend only answers for people who share an order with the viewer, and for staff.
 */
export function UserProfilePanel({ viewerId, userId, onClose }: { viewerId: string; userId: string; onClose: () => void }) {
  const t = useT();
  // The viewer's id is in the key, so one account never reads another's cached answer.
  const { data, isLoading, isError } = useQuery({
    queryKey: ['public-profile', viewerId, userId],
    queryFn: () => publicProfileService.get(userId),
    staleTime: 30_000,
  });
  const { districts, upazilas } = useLocationOptions(data?.districtId ?? null);
  const place = [upazilas.find((upazila) => upazila.id === data?.upazilaId)?.name, districts.find((district) => district.id === data?.districtId)?.name]
    .filter(Boolean)
    .join(', ');

  const offered = useMemo(
    () => (data?.services ?? []).map((service) => ({ id: service.id, label: service.name, mainServiceId: service.mainServiceId, mainServiceName: service.mainServiceName })),
    [data],
  );
  const offersWork = data?.role === 'PARTNER' || data?.role === 'SPECIALIST';

  return (
    <SidePanelShell title={t('Profile')} onClose={onClose}>
      {isLoading && <LoadingState />}
      {isError && <p className="text-[14px] font-medium text-[#d64545]">{t('This profile cannot be shown.')}</p>}
      {data && (
        <div className="flex w-full flex-col gap-[24px] pb-[24px]">
          <div className="flex flex-col items-center gap-[8px] text-center">
            <ProfilePhoto photoUrl={data.profilePhoto} />
            <h3 className="flex items-center justify-center gap-[6px] text-[20px] font-semibold tracking-[-0.4px] text-ink">
              {data.name || t('Unnamed')}
              {/* Black tick = number verified by OTP, blue = paid verification too. */}
              <MemberVerifyTick isVerified={data.isVerified} isPayVerified={data.isPayVerified} isLoggedIn={data.isLoggedIn} size={18} />
            </h3>
            {/* A partner shows their level ("Top Rated Partner", "New Partner"...), which already says "partner". */}
            {data.role === 'PARTNER' && data.level ? (
              <LevelPill level={data.level} />
            ) : (
              <span className="rounded-full bg-secondary/40 px-[12px] py-[2px] text-[13px] font-semibold text-ink">{t(roleLabel(data.role) ?? data.role)}</span>
            )}
            {place && <span className="text-[13px] font-medium text-muted">{place}</span>}
            {/* Whether a message reaches them now. Offline means their phone number is the only way in. */}
            {data.isOnline !== undefined && (
              <span className="flex items-center gap-[6px] text-[13px] font-medium text-muted">
                <PresenceDot isOnline={data.isOnline} size={8} />
                {data.isOnline ? t('Online now') : t('Offline')}
              </span>
            )}
          </div>

          {data.stats && (
            <div className="grid grid-cols-2 gap-[8px]">
              <Stat value={data.stats.rating > 0 ? `★ ${data.stats.rating.toFixed(1)}` : t('New')} label={`${t('Rating')} (${data.stats.count})`} />
              <Stat value={String(data.stats.completedOrders)} label={t('Completed orders')} />
            </div>
          )}

          {offersWork && <OfferedServicesView title={t('Services')} services={offered} isLoading={false} emptyText={t('No service added yet.')} />}
          {/* A digital partner delivers online, so they have no area to show (owner, 2026-12-29). */}
          {data.role === 'PARTNER' && data.kind !== 'DIGITAL' && (
            <ServiceAreasView title={t('Service areas')} areas={data.areas} isLoading={false} emptyText={t('No service area added yet.')} />
          )}

          {data.stats && (
            <section className="flex w-full flex-col gap-[12px] border-t border-line pt-[24px]">
              <h4 className="text-[16px] font-semibold text-ink">{t('Reviews')}</h4>
              <ReviewList reviews={data.stats.reviews} emptyText={t('No reviews yet.')} />
            </section>
          )}
        </div>
      )}
    </SidePanelShell>
  );
}
