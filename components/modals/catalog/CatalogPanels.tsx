'use client';

import { useCatalogPanelStore } from '@/store/useCatalogPanelStore';
import { Order } from '@/types/order.types';
import { CartCheckoutPanel } from './CartCheckoutPanel';
import { CustomOrderPanel } from './CustomOrderPanel';
import { MainServiceDetailsPanel } from './MainServiceDetailsPanel';
import { SubServiceDetailsPanel } from './SubServiceDetailsPanel';
import { ScheduleDialogHost } from './ScheduleDialogHost';

/* The one open Services-tab panel, if any: a sub-service's details, the cart checkout or the Custom request. */
export function CatalogPanels({ onOrderPlaced }: { onOrderPlaced: (order: Order) => void }) {
  return (
    <>
      <ScheduleDialogHost />
      <OpenPanel onOrderPlaced={onOrderPlaced} />
    </>
  );
}

function OpenPanel({ onOrderPlaced }: { onOrderPlaced: (order: Order) => void }) {
  const { kind, mainServiceId, subServiceId, partnerUserId, close } = useCatalogPanelStore();
  const placed = (order: Order) => {
    close();
    onOrderPlaced(order);
  };

  // The custom request may open without a chat (from a + button): the client picks the service inside it.
  if (kind === 'custom') return <CustomOrderPanel mainServiceId={mainServiceId} partnerUserId={partnerUserId} onClose={close} onPlaced={placed} />;
  if (!kind || !mainServiceId) return null;

  if (kind === 'mainService') return <MainServiceDetailsPanel key={mainServiceId} mainServiceId={mainServiceId} onClose={close} />;
  if (kind === 'subService' && subServiceId) return <SubServiceDetailsPanel mainServiceId={mainServiceId} subServiceId={subServiceId} partnerUserId={partnerUserId} onClose={close} />;
  if (kind === 'checkout') return <CartCheckoutPanel mainServiceId={mainServiceId} onClose={close} onPlaced={placed} />;
  return null;
}
