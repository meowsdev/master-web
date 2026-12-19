'use client';

import { useSpecialistOrders, useSpecialistStatusUpdate } from '@/hooks/useSpecialistOrders';
import { selectOpenOrderId, useOrderHistoryStore } from '@/store/useOrderHistoryStore';
import { ChatEmptyHeader } from '../ChatEmptyHeader';
import { SwitchOption } from '../switch-account/useSwitchAccount';
import { PartnerOrderWorkspace } from '../partner/PartnerOrderWorkspace';
import { useT } from '@/lib/i18n';

interface SpecialistCanvasProps {
  userId: string;
  onBack: () => void;
  onSwitchAccount?: () => void;
  /** Switch Account's dropdown: Switch to Partner / Switch to Client. */
  switchOptions?: SwitchOption[] | null;
  onChooseSwitch?: (option: SwitchOption) => void;
  onStartCall: (type: 'voice' | 'video') => void;
}

/*
 * The specialist's main area: the job they opened, or an empty canvas until they pick one. A job is worked with the
 * same screen as a partner's (details, extra charges, payment, chat, finish work); only assigning a worker and
 * rating the client are left out, and the backend refuses a specialist those anyway.
 */
export function SpecialistCanvas({ userId, onBack, onSwitchAccount, switchOptions, onChooseSwitch, onStartCall }: SpecialistCanvasProps) {
  const t = useT();
  const { data: orders = [] } = useSpecialistOrders(userId);
  const openOrderId = useOrderHistoryStore(selectOpenOrderId(userId));
  // Only an order that is really in this specialist's list can be shown, whatever id was remembered.
  const order = orders.find((item) => item.id === openOrderId);
  const { updateStatus, isUpdating } = useSpecialistStatusUpdate(userId, order?.id);

  if (!order) {
    return (
      <>
        <ChatEmptyHeader onSwitchAccount={onSwitchAccount} switchOptions={switchOptions} onChooseSwitch={onChooseSwitch} menuItems={[]} />
        <div className="flex flex-1 items-center justify-center bg-surface text-[14px] font-medium text-muted">{t('Choose a job to see its details.')}</div>
      </>
    );
  }
  return <PartnerOrderWorkspace key={order.id} order={order} userId={userId} viewer="SPECIALIST" onBack={onBack} onUpdateStatus={updateStatus} isUpdatingStatus={isUpdating} onStartCall={onStartCall} />;
}
