import { Invoice02Icon, ShoppingBag01Icon } from '@hugeicons/core-free-icons';
import type { PlusMenuItem } from '@/components/super-app/PlusMenuButton';
import { useOrderPanelStore } from '@/store/useOrderPanelStore';

/*
 * What the green + offers to an admin or a provider: a New order, or a Quotation (a custom order made with its
 * first price, item by item, for the customer to accept in the order chat). Both open the same New order form;
 * the Quotation one starts in its Quotation mode.
 */
export function newOrderMenu(newOrderPanel: 'adminOrder' | 'providerOrder', canIssueQuotations: boolean): PlusMenuItem[] {
  return [
    { label: 'New order', icon: ShoppingBag01Icon, onClick: () => useOrderPanelStore.getState().open(null, newOrderPanel) },
    ...(canIssueQuotations ? [{ label: 'Quotation', icon: Invoice02Icon, onClick: () => useOrderPanelStore.getState().open(null, 'quotation') }] : []),
  ];
}
