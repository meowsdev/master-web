/*
 * Which roles see which parts of the one staff workspace. These only choose what to show; the backend's role
 * guards decide what is allowed, and each entry below mirrors one of them.
 */

/** What a staff member may do in the workspace. Every staff role sees all orders and can chat in them. */
export interface StaffPermissions {
  /** Services tab: create and edit services and main services. */
  canManageServices: boolean;
  /** Providers / Technicians / Customers tabs: direct support chat with members. */
  canChatWithMembers: boolean;
  /** Open a member's details panel (orders, reviews, restrict). */
  canViewMemberDetails: boolean;
  /** The + that adds a provider or customer. */
  canAddMembers: boolean;
  /** Ban or unban a member. */
  canBanMembers: boolean;
  /** Add a technician or move one to another provider (backend: TECHNICIAN_MANAGER_ROLES). */
  canManageTechnicians: boolean;
  /** The + that places an order for a customer. */
  canCreateOrders: boolean;
  /** "Send to a provider" on an order nobody has taken. */
  canAssignOrders: boolean;
  /** Send a completed order back for revision within the 7-day warranty (backend: ADMIN or the order's customer). */
  canSendToRevision: boolean;
  /** Review a job's parts / costs, change the amounts and approve (backend: ADMIN). */
  canReviewExpenses: boolean;
  /** Staff tab: add Manager / Support / HR / Counselor, change position, turn off (backend: ADMIN). */
  canManageStaff: boolean;
  /** A provider's own commission percent, on their details panel (backend: ADMIN). */
  canSetCommission: boolean;
  /** Withdrawals tab: providers' withdrawal requests, mark paid or reject (backend: ADMIN). */
  canManagePayouts: boolean;
  /** Earnings tab: the platform's commission income, per month and per partner (backend: ADMIN). */
  canViewEarnings: boolean;
  /** Dues tab: providers who owe, and reminders to pay (backend: ADMIN, MANAGER). */
  canManageDues: boolean;
  /** Levels tab: every provider's level and the targets, read-only (backend: ADMIN, MANAGER). */
  canViewLevels: boolean;
  /** Provider levels: edit each level's targets, give providers a level by hand, run the evaluation now (backend: ADMIN). */
  canManageLevels: boolean;
  /** A provider's verification: NID pictures and family numbers (backend: ADMIN, MANAGER). */
  canViewKyc: boolean;
  /** Approve or reject a provider's verification (backend: ADMIN). */
  canReviewKyc: boolean;
  /** Hide a customer review, or show it again (backend: ADMIN). New reviews are public. */
  canModerateReviews: boolean;
  /** Put any running order on hold with a reason, or resume it (backend: ORDER_HOLD_STAFF_ROLES = ADMIN, MANAGER). */
  canHoldOrders: boolean;
  /** The order status box: set any status at any time, with a reason (backend: ORDER_STATUS_STAFF_ROLES = ADMIN). */
  canChangeOrderStatus: boolean;
  /** The + button's Quotation, and editing a quotation order's price (backend: order-placement admin/quotation, order-quote, ADMIN). */
  canIssueQuotations: boolean;
  /** "সবাইকে মেসেজ": offers and notices to many customers / providers / technicians (backend: broadcasts, ADMIN). */
  canSendBroadcasts: boolean;
  /** The logged-out welcome banner's slides (backend: admin/welcome-banners, ADMIN). */
  canManageWelcomeBanner: boolean;
}

const NONE: StaffPermissions = {
  canManageServices: false,
  canChatWithMembers: false,
  canViewMemberDetails: false,
  canAddMembers: false,
  canBanMembers: false,
  canManageTechnicians: false,
  canCreateOrders: false,
  canAssignOrders: false,
  canSendToRevision: false,
  canReviewExpenses: false,
  canManageStaff: false,
  canSetCommission: false,
  canManagePayouts: false,
  canViewEarnings: false,
  canManageDues: false,
  canViewLevels: false,
  canManageLevels: false,
  canViewKyc: false,
  canReviewKyc: false,
  canModerateReviews: false,
  canHoldOrders: false,
  canChangeOrderStatus: false,
  canIssueQuotations: false,
  canSendBroadcasts: false,
  canManageWelcomeBanner: false,
};

const MANAGER: StaffPermissions = {
  canManageServices: true,
  canChatWithMembers: true,
  canViewMemberDetails: true,
  canAddMembers: true,
  canBanMembers: false,
  canManageTechnicians: false,
  canCreateOrders: true,
  canAssignOrders: true,
  canSendToRevision: false,
  canReviewExpenses: false,
  canManageStaff: false,
  canSetCommission: false,
  canManagePayouts: false,
  canViewEarnings: false,
  canManageDues: true,
  canViewLevels: true,
  canManageLevels: false,
  canViewKyc: true,
  canReviewKyc: false,
  canModerateReviews: false,
  canHoldOrders: true,
  canChangeOrderStatus: false,
  canIssueQuotations: false,
  canSendBroadcasts: false,
  canManageWelcomeBanner: false,
};

const PERMISSIONS_BY_ROLE: Record<string, StaffPermissions> = {
  ADMIN: { ...MANAGER, canBanMembers: true, canManageTechnicians: true, canSendToRevision: true, canReviewExpenses: true, canManageStaff: true, canSetCommission: true, canManagePayouts: true, canViewEarnings: true, canManageLevels: true, canReviewKyc: true, canModerateReviews: true, canChangeOrderStatus: true, canIssueQuotations: true, canSendBroadcasts: true, canManageWelcomeBanner: true },
  MANAGER,
  // Support chat is open to support staff; member management is not (admin-members is ADMIN/MANAGER).
  SUPPORT: { ...NONE, canChatWithMembers: true },
  // HR and counselors: every order and its chat, nothing else.
  HR: NONE,
  COUNSELOR: NONE,
};

/** Staff roles share one workspace (orders, chat, and whatever their permissions add). */
export const isStaffRole = (role?: string | null): boolean => Boolean(role && role in PERMISSIONS_BY_ROLE);

export const staffPermissions = (role?: string | null): StaffPermissions => (role && PERMISSIONS_BY_ROLE[role]) || NONE;
