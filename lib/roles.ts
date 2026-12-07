/*
 * Which roles see which parts of the one staff workspace. These only choose what to show; the backend's role
 * guards decide what is allowed, and each entry below mirrors one of them.
 */

/** What a staff member may do in the workspace. Every staff role sees all orders and can chat in them. */
export interface StaffPermissions {
  /** Services tab: create and edit services and main services. */
  canManageServices: boolean;
  /** Services tab, read-only: browse the published services and book one for a customer (with canCreateOrders). */
  canViewServices: boolean;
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
  /** The company's profile shown to members in Support, its reviews, the Custom card's wording (backend: ADMIN). */
  canEditCompanyProfile: boolean;
  /** Members' full phone numbers; other staff see them partly hidden (backend: contact-privacy, ADMIN). */
  canSeePhoneNumbers: boolean;
  /** Move an order to another counselor (backend: order-counselor handover; ADMIN, MANAGER). */
  canHandoverOrders: boolean;
  /** Settings: edit and publish the provider terms (backend: admin/provider-terms, ADMIN only). */
  canEditProviderTerms: boolean;
}

const NONE: StaffPermissions = {
  canManageServices: false,
  canViewServices: false,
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
  canEditCompanyProfile: false,
  canSeePhoneNumbers: false,
  canHandoverOrders: false,
  canEditProviderTerms: false,
};

const MANAGER: StaffPermissions = {
  canManageServices: true,
  canViewServices: true,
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
  canEditCompanyProfile: false,
  canSeePhoneNumbers: false,
  canHandoverOrders: true,
  canEditProviderTerms: false,
};

/*
 * Counselors (owner, 2026-12-07: the admin's switch panel was closed): the orders and support exactly as an admin, on
 * the same screens. Orders: create, send to a provider, status, hold, quotation, cost review, revision, request
 * approvals, handover. Support: chat, member details, add members and technicians, verification papers and approving
 * providers, ban, full phone numbers, the Due and level chips. Nothing else. Same list as the backend's
 * COUNSELOR_FIXED_PERMISSIONS (auth/counselor-permissions.ts).
 */
const COUNSELOR: StaffPermissions = {
  ...NONE,
  // Services: see them and book one for a customer (owner, 2026-12-07); never add or edit a service or package.
  canViewServices: true,
  canChatWithMembers: true,
  canViewMemberDetails: true,
  canAddMembers: true,
  canBanMembers: true,
  canManageTechnicians: true,
  canCreateOrders: true,
  canAssignOrders: true,
  canSendToRevision: true,
  canReviewExpenses: true,
  canManageDues: true,
  canViewLevels: true,
  canViewKyc: true,
  canReviewKyc: true,
  canHoldOrders: true,
  canChangeOrderStatus: true,
  canIssueQuotations: true,
  canSeePhoneNumbers: true,
  canHandoverOrders: true,
};

const PERMISSIONS_BY_ROLE: Record<string, StaffPermissions> = {
  ADMIN: { ...MANAGER, canBanMembers: true, canManageTechnicians: true, canSendToRevision: true, canReviewExpenses: true, canManageStaff: true, canSetCommission: true, canManagePayouts: true, canViewEarnings: true, canManageLevels: true, canReviewKyc: true, canModerateReviews: true, canChangeOrderStatus: true, canIssueQuotations: true, canSendBroadcasts: true, canManageWelcomeBanner: true, canEditCompanyProfile: true, canSeePhoneNumbers: true, canHandoverOrders: true, canEditProviderTerms: true },
  MANAGER,
  // Support chat is open to support staff; member management is not (admin-members is ADMIN/MANAGER).
  SUPPORT: { ...NONE, canChatWithMembers: true },
  // HR: every order and its chat, nothing else.
  HR: NONE,
  COUNSELOR,
};

/** What an admin can switch on for counselors: everything an admin does, except managing staff and these switches. */
export type CounselorPermissionKey = Exclude<keyof StaffPermissions, 'canManageStaff'>;
export type CounselorPermissions = Partial<Record<CounselorPermissionKey, boolean>>;

/** Staff roles share one workspace (orders, chat, and whatever their permissions add). */
export const isStaffRole = (role?: string | null): boolean => Boolean(role && role in PERMISSIONS_BY_ROLE);

/** A role's permissions (all false for anyone who is not staff). */
export const staffPermissions = (role?: string | null): StaffPermissions => (role && PERMISSIONS_BY_ROLE[role]) || NONE;
