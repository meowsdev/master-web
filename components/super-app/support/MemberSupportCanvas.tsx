'use client';

import { useEffect } from 'react';
import { useQuery } from '@tanstack/react-query';
import { supportChatService } from '@/services/support-chat.service';
import { useOrderPanelStore } from '@/store/useOrderPanelStore';
import { COMPANY_PROFILE_QUERY_KEY, CompanyProfile, companyProfileService } from '@/services/company-profile.service';
import { SupportChatWindow } from './SupportChatWindow';
import { SupportAvatar } from './SupportAvatar';
import { CompanyProfileDrawer } from './CompanyProfileDrawer';

/** Until an admin fills the company profile (or while it loads / cannot load), the drawer shows plain "Support". */
const NO_COMPANY: CompanyProfile = { name: null, tagline: null, bio: null, logoUrl: null, updatedAt: null };

/** Wide screens have room for the chat and the drawer side by side; on a phone the drawer would cover the chat. */
const isWideScreen = () => typeof window !== 'undefined' && window.matchMedia('(min-width: 768px)').matches;

/*
 * A provider's, technician's or customer's "Support" chat with the platform's staff. The thread is created the first
 * time they open it. Like a service's details, the company's profile opens in the right-hand drawer: on its own when
 * Support is opened (wide screens), and whenever the chat header is pressed. The header shows the company's logo,
 * name and tagline once an admin has set them (until then, or if they cannot be loaded, the plain "Support" header).
 */
export function MemberSupportCanvas({ userId, onBack, onRequireAuth }: { userId: string | null; onBack: () => void; onRequireAuth?: () => void }) {
  const isCompanyOpen = useOrderPanelStore((state) => state.kind === 'companyProfile');
  const openPanel = useOrderPanelStore((state) => state.open);
  const closePanel = useOrderPanelStore((state) => state.close);
  // A visitor who is not logged in (userId null) has no thread yet; it is made once they log in.
  const { data: thread } = useQuery({
    queryKey: ['support-own-thread', userId],
    queryFn: supportChatService.openOwnThread,
    enabled: userId !== null,
  });
  const isGuest = userId === null;
  // The login opens on the right, so the company drawer steps aside for it.
  const requireAuth = onRequireAuth
    ? () => {
        if (useOrderPanelStore.getState().kind === 'companyProfile') closePanel();
        onRequireAuth();
      }
    : undefined;
  const { data: company } = useQuery({
    queryKey: COMPANY_PROFILE_QUERY_KEY,
    queryFn: companyProfileService.get,
    staleTime: 5 * 60 * 1000,
    retry: 1,
  });

  // Opening Support opens the company drawer too; leaving Support closes it, so it never stays open over another chat.
  useEffect(() => {
    if (isWideScreen()) useOrderPanelStore.getState().open(null, 'companyProfile');
    return () => {
      if (useOrderPanelStore.getState().kind === 'companyProfile') useOrderPanelStore.getState().close();
    };
  }, []);

  return (
    <>
      <SupportChatWindow
        userId={userId ?? ''}
        onRequireAuth={isGuest ? requireAuth : undefined}
        threadId={thread?.threadId ?? null}
        title={company?.name || 'Support'}
        subtitle={company?.tagline || 'Chat with our team'}
        avatar={
          company?.logoUrl ? (
            <SupportAvatar name={company.name || 'Support'} photo={company.logoUrl} sizeClass="size-[36px]" isLogo />
          ) : (
            <span className="flex size-[36px] shrink-0 items-center justify-center rounded-full bg-primary text-[16px] font-semibold text-white">S</span>
          )
        }
        isViewerSupport={false}
        onBack={onBack}
        onOpenProfile={() => openPanel(null, 'companyProfile')}
        emptyHint={isGuest ? 'আমাদের টিমকে মেসেজ করতে লগ ইন করুন। শুধু নম্বর আর OTP লাগবে, উত্তর এখানেই পাবেন।' : 'Write to our team. We will reply here.'}
      />
      {isCompanyOpen && <CompanyProfileDrawer profile={company ?? NO_COMPANY} onClose={closePanel} />}
    </>
  );
}
