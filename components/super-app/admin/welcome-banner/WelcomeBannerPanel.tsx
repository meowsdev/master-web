'use client';

import { SidePanelShell } from '@/components/modals/SidePanelShell';
import { WelcomeBannerManager } from '@/components/modals/profile/WelcomeBannerManager';
import { MobileAppPromoCard } from '../../MobileAppPromoCard';
import { useT } from '@/lib/i18n';

/*
 * Admin (the banner icon on the rail): the logged-out welcome banner. On top, exactly what visitors see now; below,
 * the slides to add or delete (also in Company Profile → edit).
 */
export function WelcomeBannerPanel({ onClose }: { onClose: () => void }) {
  const t = useT();
  return (
    <SidePanelShell title={t('Banner before login')} onClose={onClose}>
      <p className="text-[13px] font-semibold text-muted">{t('What visitors see')}</p>
      {/* The real 500px card, shrunk to fit the panel. */}
      <div className="mt-[8px] flex justify-center">
        <div style={{ zoom: 0.9 }}>
          <MobileAppPromoCard />
        </div>
      </div>
      <div className="mt-[16px] pb-[24px]">
        <WelcomeBannerManager />
      </div>
    </SidePanelShell>
  );
}
