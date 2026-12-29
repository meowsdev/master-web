'use client';

import { useStaffPermissions } from '@/hooks/useStaffPermissions';
import { selectOpenOrderId, useOrderHistoryStore } from '@/store/useOrderHistoryStore';
import { RailTab } from '@/types/super-app.types';
import { SwitchAccountButton, SwitchAccountState } from '../switch-account/SwitchAccountButton';
import { SWITCH_BUTTON_CLASS } from '../ChatEmptyHeader';
import { ChatEmptyHeader } from '../ChatEmptyHeader';
import { AdminOrderWorkspace } from './AdminOrderWorkspace';
import { AdminPanels } from './AdminPanels';
import { ConversationHeader } from '../ConversationHeader';
import { useMainServiceView } from '@/components/modals/catalog/MainServiceDetailsPanel';
import { HEADER_BAR_HEIGHT_CLASS } from '@/components/modals/side-panel';
import { useAdminCatalogStore } from '@/store/useAdminCatalogStore';
import { useCatalogPanelStore } from '@/store/useCatalogPanelStore';
import { ServicesTab } from '../catalog/ServicesTab';
import { useAdminOrders } from './AdminOrdersSidebar';
import { AdminSupportCanvas } from '../support/AdminSupportCanvas';
import { supportRoleForTab } from '../support/support-tabs';
import { Skeleton } from '@/components/ui/Skeleton';
import { useT } from '@/lib/i18n';

/* Every staff member's main area: the selected order, or the empty landing canvas (always on the Services tab); management panels and the service form slide in on top. */
export function AdminCanvas({ userId, activeRailTab, onBack, switchAccount }: { userId: string; activeRailTab: RailTab; onBack: () => void; switchAccount?: SwitchAccountState }) {
  const { data: orders = [] } = useAdminOrders(userId);
  const openOrderId = useOrderHistoryStore(selectOpenOrderId(userId));
  const order = orders.find((item) => item.id === openOrderId);
  const { canViewServices, canManageServices, canChatWithMembers } = useStaffPermissions();
  // Services shows the catalog the way the client sees it; Staff, Withdrawals, Earnings, Dues and Levels keep an empty canvas. Their panels open on the right.
  const isCatalogTab = canViewServices && activeRailTab === 'SERVICES';
  const isServicesTab = isCatalogTab || activeRailTab === 'STAFF' || activeRailTab === 'WITHDRAWALS' || activeRailTab === 'EARNINGS' || activeRailTab === 'DUES' || activeRailTab === 'LEVELS' || activeRailTab === 'SETTINGS';
  const supportRole = canChatWithMembers ? supportRoleForTab(activeRailTab) : null;

  return (
    <>
      {supportRole ? (
        <AdminSupportCanvas userId={userId} role={supportRole} onBack={onBack} switchAccount={switchAccount} />
      ) : isCatalogTab ? (
        <CatalogCanvas canEdit={canManageServices} onBack={onBack} switchAccount={switchAccount} />
      ) : !isServicesTab && order ? (
        <AdminOrderWorkspace key={order.id} order={order} userId={userId} onBack={onBack} />
      ) : (
        <>
          <ChatEmptyHeader switchAccount={switchAccount} menuItems={[]} />
          <div className="flex-1 bg-surface" />
        </>
      )}
      <AdminPanels />
    </>
  );
}

/*
 * Services tab: the client's Services screen for the main service picked on the left, with the staff edit controls on.
 * Without service rights (counselors): exactly the client's screen, whose cart books for a client by phone.
 */
function CatalogCanvas({ canEdit, onBack, switchAccount }: { canEdit: boolean; onBack: () => void; switchAccount?: SwitchAccountState }) {
  const t = useT();
  const mainServiceId = useAdminCatalogStore((state) => state.mainServiceId);
  return (
    <>
      {mainServiceId ? (
        <MainServiceHeader key={`header-${mainServiceId}`} mainServiceId={mainServiceId} canEdit={canEdit} onBack={onBack} />
      ) : (
        <header className={`flex ${HEADER_BAR_HEIGHT_CLASS} shrink-0 items-center justify-end gap-[12px] border-b border-line bg-white px-[16px]`}>
          {switchAccount && <SwitchAccountButton state={switchAccount} className={SWITCH_BUTTON_CLASS} />}
        </header>
      )}
      {mainServiceId ? (
        <ServicesTab key={`services-${mainServiceId}`} mainServiceId={mainServiceId} isAuthenticated onRequireAuth={() => {}} canEdit={canEdit} />
      ) : (
        <div className="flex flex-1 items-center justify-center bg-white text-[15px] font-medium text-muted">{t('Choose a service on the left')}</div>
      )}
    </>
  );
}

const isImageSource = (value: string) => /^(https?:)?\//.test(value);

/*
 * The open main service, as a client's or partner's chat shows it: picture, name and star rating. The name opens
 * its details on the right, where staff also edit it (name, description, icon, category, publish).
 */
function MainServiceHeader({ mainServiceId, canEdit, onBack }: { mainServiceId: string; canEdit: boolean; onBack: () => void }) {
  const t = useT();
  const openMainService = useCatalogPanelStore((state) => state.openMainService);
  const { data } = useMainServiceView(mainServiceId);
  const picture = data?.iconUrl ?? null;
  const average = data?.rating?.average ?? null;
  const openDetails = () => openMainService(mainServiceId);

  return (
    <ConversationHeader
      picture={
        <span className="flex size-[36px] shrink-0 items-center justify-center overflow-hidden rounded-full bg-secondary text-[18px]">
          {picture && isImageSource(picture) ? (
            // eslint-disable-next-line @next/next/no-img-element -- pictures come from arbitrary upload hosts
            <img src={picture} alt="" className="size-full object-cover" />
          ) : (
            picture ? <span aria-hidden>{picture}</span> : <Skeleton className="size-full" />
          )}
        </span>
      }
      title={data?.name ?? '...'}
      ratingLabel={average !== null ? average.toFixed(1) : t('New')}
      backLabel="Back to services"
      onBack={onBack}
      onOpenTitle={openDetails}
      menuItems={[{ label: canEdit ? t('Service info & edit') : t('Service info'), onSelect: openDetails }]}
    />
  );
}
