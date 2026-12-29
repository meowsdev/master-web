import { create } from 'zustand';

/** orderDetails: everything about one order (who, what, where, money, reviews), for every role. assign / extraCharge / complete: the partner's job panels. adminMember: one partner/specialist/client's details (orderId holds the member's user id). adminAddMember: the form that adds one (orderId holds the role: PARTNER, SPECIALIST or CLIENT). adminOrder: the admin's new-order form (orderId is null). partnerOrder: the same form for a partner's own client (orderId is null). adminAssign: send an unaccepted order to a partner (orderId holds the order id). revision: send a completed order back for revision (orderId holds the order id). adminStaff: one staff member (orderId holds their user id); adminAddStaff: the add-staff form. statusChange: the status box's form (why, did the client pay, parts costs), for the option in useStatusChangeStore. statusRequestReview: an admin answers a partner's hold / cancel request (orderId holds the order id). expenseClaim / expenseReview: the partner sends a job's costs, an admin reviews them (orderId holds the order id). advance: the client's Pay Now panel. quotation: the + button's Quotation, the New order form in its Quotation mode (orderId is null). holdOrder: staff's Hold order, the New order form kept on hold with no partner (orderId is null). adminUnserved: an order no partner could take, from the Orders list's Unserved chip (orderId holds the request id). companyProfile: the company's About Us, opened from a member's Support chat header (orderId is null). adminOrderConfirmNotice: Settings > what a client sees once they confirm an order (orderId is null). adminSiteMeta: Settings > what a shared link shows and the browser tab's icon (orderId is null). messageSeen: who has seen one of my chat messages (orderId holds the order id; the message is in useMessageSeenStore). userProfile: a chat member's profile, opened by tapping their name on a message (orderId holds their user id). admin*: the admin's management panels (orderId is null, except adminService where it holds the service id, or 'new' / 'new:<categoryId>' while creating one under a main service). */
export type OrderPanelKind = 'orderDetails' | 'assign' | 'extraCharge' | 'complete' | 'advance' | 'adminService' | 'adminCategory' | 'adminPartners'  | 'adminMember' | 'adminAddMember' | 'adminOrder' | 'partnerOrder' | 'partnerKyc' | 'adminAssign' | 'revision' | 'expenseClaim' | 'expenseReview' | 'adminStaff' | 'adminAddStaff' | 'quote' | 'delivery' | 'adminCatalog' | 'adminWithdrawal' | 'adminLevelTargets' | 'adminDispatchRanking' | 'adminPartnerTerms' | 'adminKycFill' | 'adminPartnerLevel' | 'companyProfile' | 'quotation' | 'holdOrder' | 'adminUnserved' | 'userProfile' | 'messageSeen' | 'statusRequestReview' | 'statusChange' | 'adminReassign' | 'adminBroadcast' | 'adminWelcomeBanner' | 'adminCounselorPermissions' | 'adminSitePage' | 'adminCompanyProfile' | 'adminCompanySection' | 'adminOrderConfirmNotice' | 'adminSiteMeta' | 'counselorHandover' | 'revisionAllowance';

interface PartnerPanelState {
  /** Which order the open panel belongs to, so it never shows over another order. */
  orderId: string | null;
  kind: OrderPanelKind | null;
  open: (orderId: string | null, kind: OrderPanelKind) => void;
  close: () => void;
}

/**
 * Right-hand panels that belong to one order (the partner's assign / extra charge / work complete, the
 * client's advance payment). They open from inside a chat, far from useSuperAppModals, so their state
 * lives here and that hook joins it to the one-panel-at-a-time rule. Holds ids only, no data.
 */
export const useOrderPanelStore = create<PartnerPanelState>((set) => ({
  orderId: null,
  kind: null,
  open: (orderId, kind) => set({ orderId, kind }),
  close: () => set({ orderId: null, kind: null }),
}));
