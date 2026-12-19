'use client';

import { useQuery } from '@tanstack/react-query';
import { servicesService } from '@/services/services.service';
import { useOrderPanelStore } from '@/store/useOrderPanelStore';
import { useAuthStore } from '@/store/useAuthStore';
import { AdminCategoryPanel } from './panels/AdminCategoryPanel';
import { AdminCatalogPanel } from './panels/AdminCatalogPanel';
import { AdminAddMemberPanel } from './panels/AdminAddMemberPanel';
import { AdminAssignOrderPanel } from './panels/AdminAssignOrderPanel';
import { AdminCreateOrderPanel } from './panels/AdminCreateOrderPanel';
import { MemberDetailsPanel } from './member/MemberDetailsPanel';
import { AdminServicePanel } from './panels/AdminServicePanel';
import { PartnersPanel } from './panels/PartnersPanel';
import { AddStaffPanel, StaffDetailsPanel } from './staff/StaffPanels';
import { WithdrawalPanel } from './withdrawals/WithdrawalPanel';
import { LevelTargetsPanel, PartnerLevelPanel } from './levels/LevelPanels';
import { DispatchRankingPanel } from './dispatch/DispatchRankingPanel';
import { CompanyProfileEditor } from '@/components/modals/profile/CompanyProfileEditor';
import { CompanySectionPanel, isCompanySectionKey } from './settings/CompanySectionPanel';
import { OrderConfirmNoticePanel } from './settings/OrderConfirmNoticePanel';
import { SiteMetaPanel } from './settings/SiteMetaPanel';
import { SitePageEditorPanel } from './site-pages/SitePageEditorPanel';
import { sitePageInfo } from './site-pages/site-page-list';
import { CounselorHandoverPanel } from './staff/CounselorHandoverPanel';
import { PartnerTermsEditorPanel } from './terms/PartnerTermsEditorPanel';
import { AdminKycFillPanel } from './member/AdminKycFillPanel';
import { UnservedRequestPanel } from './unserved/UnservedRequestPanel';
import { useStaffPermissions } from '@/hooks/useStaffPermissions';
import { BroadcastPanel } from './broadcast/BroadcastPanel';
import { WelcomeBannerPanel } from './welcome-banner/WelcomeBannerPanel';

/* The management panel the admin's rail opened, if any. */
export function AdminPanels() {
  const kind = useOrderPanelStore((state) => state.kind);
  const target = useOrderPanelStore((state) => state.orderId);
  const { data: services = [] } = useQuery({ queryKey: ['admin-services'], queryFn: () => servicesService.getServices() });
  const close = useOrderPanelStore((state) => state.close);
  const open = useOrderPanelStore((state) => state.open);
  const adminId = useAuthStore((state) => state.user?.id);
  const { canIssueQuotations, canSendBroadcasts, canManageWelcomeBanner, canHandoverOrders, canEditCompanyProfile } = useStaffPermissions();

  if (kind === 'adminService') {
    // 'new' or 'new:<categoryId>' creates; anything else is a service id to edit.
    const isCreating = target === 'new' || Boolean(target?.startsWith('new:'));
    const service = isCreating ? null : services.find((item) => item.id === target) ?? null;
    // Editing waits for the service to load. The key gives each service (or new form) a fresh state.
    if (!isCreating && !service) return null;
    return <AdminServicePanel key={target} service={service} defaultCategoryId={target?.startsWith('new:') ? target.slice(4) : undefined} onClose={close} />;
  }
  // "Message everyone" (target: the list it was opened from, the first audience).
  if (kind === 'adminBroadcast' && adminId && canSendBroadcasts) {
    const initialRole = target === 'PARTNER' || target === 'SPECIALIST' || target === 'ALL' ? target : 'CLIENT';
    return <BroadcastPanel adminId={adminId} initialRole={initialRole} onClose={close} />;
  }
  if (kind === 'adminWelcomeBanner' && canManageWelcomeBanner) return <WelcomeBannerPanel onClose={close} />;
  if (kind === 'adminCategory') return <AdminCategoryPanel onClose={close} />;
  if (kind === 'adminCatalog') return <AdminCatalogPanel onClose={close} />;
  if (kind === 'adminPartners') return <PartnersPanel onClose={close} />;
  if (kind === 'adminAddMember' && adminId && (target === 'PARTNER' || target === 'SPECIALIST' || target === 'CLIENT')) {
    return <AdminAddMemberPanel key={target} adminId={adminId} role={target} onClose={close} />;
  }
  // One panel per order: another order gets a fresh list and mode.
  if (kind === 'adminAssign' && target && adminId) return <AdminAssignOrderPanel key={target} adminId={adminId} orderId={target} onClose={close} />;
  // A running order whose partner has not arrived (usually late): to another partner, removing the old one.
  if (kind === 'adminReassign' && target && adminId) return <AdminAssignOrderPanel key={`re-${target}`} adminId={adminId} orderId={target} isReassign onClose={close} />;
  // Give an order to another counselor (admin, manager, a counselor with the switch on).
  if (kind === 'counselorHandover' && target && adminId && canHandoverOrders) return <CounselorHandoverPanel key={target} userId={adminId} orderId={target} onClose={close} />;
  if (kind === 'adminOrder' && adminId) return <AdminCreateOrderPanel key="order" adminId={adminId} onClose={close} />;
  // The + button's Quotation: the same form, in its Quotation mode.
  // The + button's Hold order: the same form, kept on hold with no partner until staff send it to one.
  if (kind === 'holdOrder' && adminId) return <AdminCreateOrderPanel key="hold" adminId={adminId} initialKind="HOLD" onClose={close} />;
  if (kind === 'quotation' && adminId && canIssueQuotations) return <AdminCreateOrderPanel key="quotation" adminId={adminId} initialKind="QUOTATION" onClose={close} />;
  // One panel per member: a different person gets fresh state.
  if (kind === 'adminMember' && target && adminId) return <MemberDetailsPanel key={target} adminId={adminId} memberId={target} onClose={close} />;
  // One panel per request: another one gets a fresh note.
  if (kind === 'adminUnserved' && target && adminId) return <UnservedRequestPanel key={target} staffId={adminId} requestId={target} onClose={close} />;
  if (kind === 'adminAddStaff' && adminId) return <AddStaffPanel adminId={adminId} onClose={close} />;
  // Admin only: what counselors may do (managing staff and these switches never go to a counselor).
  if (kind === 'adminStaff' && target && adminId) return <StaffDetailsPanel key={target} adminId={adminId} staffId={target} onClose={close} />;
  if (kind === 'adminWithdrawal' && target && adminId) return <WithdrawalPanel key={target} adminId={adminId} withdrawalId={target} onClose={close} />;
  if (kind === 'adminLevelTargets' && adminId) return <LevelTargetsPanel adminId={adminId} onClose={close} />;
  if (kind === 'adminDispatchRanking' && adminId) return <DispatchRankingPanel adminId={adminId} onClose={close} />;
  if (kind === 'adminCompanyProfile' && canEditCompanyProfile) return <CompanyProfileEditor onClose={close} sideButtons={null} />;
  if (kind === 'adminCompanySection' && isCompanySectionKey(target) && canEditCompanyProfile) return <CompanySectionPanel key={target} section={target} onClose={close} />;
  if (kind === 'adminSitePage' && target && canEditCompanyProfile) {
    const page = sitePageInfo(target);
    if (page) return <SitePageEditorPanel key={page.key} pageKey={page.key} onClose={close} />;
  }
  if (kind === 'adminPartnerTerms' && adminId) return <PartnerTermsEditorPanel adminId={adminId} onClose={close} />;
  // Settings: the advance offer and the notice a client sees right after confirming an order (owner, 2026-12-17).
  if (kind === 'adminOrderConfirmNotice' && canEditCompanyProfile) return <OrderConfirmNoticePanel onClose={close} />;
  if (kind === 'adminSiteMeta' && canEditCompanyProfile) return <SiteMetaPanel onClose={close} />;
  // The admin fills in and verifies a partner's KYC (target holds the partner's user id).
  if (kind === 'adminKycFill' && target && adminId) return <AdminKycFillPanel key={target} adminId={adminId} memberId={target} onClose={() => open(target, 'adminMember')} />;
  // One panel per partner: a different partner gets fresh state.
  if (kind === 'adminPartnerLevel' && target && adminId) return <PartnerLevelPanel key={target} adminId={adminId} partnerUserId={target} onClose={close} />;
  return null;
}
