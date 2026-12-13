/**
 * GET /partner-wallet/me/earnings. A job's income is its bill minus the approved parts / costs and the platform's
 * commission, plus the tip (the parts money is paid back, not income). `costs` fields are missing on an older backend.
 */
export interface PartnerEarnings {
  summary: {
    netIncome: number;
    thisMonth: number;
    lastMonth: number;
    completedOrders: number;
    averageOrderValue: number;
    tips: number;
    commissionPaid: number;
    /** Approved parts / costs on these jobs: spent on the work, so not income. */
    costsTotal?: number;
    /** Income from jobs the client paid in cash on site. */
    cashIncome: number;
    /** Income from jobs paid online (the platform received the money). */
    onlineIncome: number;
    /** Taken and priced jobs not finished yet, after commission. */
    expectedEarnings: number;
    activeOrders: number;
    /** What the partner owes the platform (commission on cash jobs). */
    dueAmount: number;
  };
  wallet: PartnerWalletCard;
  /** The last 6 months, oldest first. month is "YYYY-MM". */
  monthly: Array<{ month: string; orders: number; billed: number; commission: number; tips: number; costs?: number; net: number }>;
  /** The newest completed jobs first. */
  transactions: Array<{
    orderId: string;
    referenceCode: string;
    serviceName: string;
    completedAt: string;
    billed: number;
    commission: number;
    commissionRate: number;
    tip: number;
    /** Approved parts / costs of the job. */
    costs?: number;
    net: number;
    paymentMode: 'CASH' | 'ONLINE';
  }>;
}

export type PartnerLevel = 'LEVEL_0' | 'LEVEL_1' | 'LEVEL_2' | 'TOP_RATED';

/** The six level metrics (master-backend partner-leveling/level-rules.ts). */
export type LevelMetricKey = 'successScore' | 'rating' | 'responseRate' | 'orders' | 'uniqueClients' | 'earnings';

/** GET /partner-leveling/me. */
export interface PartnerLevelProgress {
  level: PartnerLevel;
  /** null at Top Rated: the targets shown are then the ones to keep it. */
  nextLevel: PartnerLevel | null;
  /** The level today's numbers would earn at the next monthly evaluation. */
  projectedLevel: PartnerLevel;
  /** Set by an admin: the monthly evaluation leaves this level as it is. */
  isLevelLocked: boolean;
  levelLockReason: string | null;
  nextEvaluationAt: string;
  /** Days the success score and response rate look back. */
  windowDays: number;
  /** Lowest first. */
  levels: Array<{ level: PartnerLevel; isReached: boolean }>;
  metrics: Array<{
    key: LevelMetricKey;
    /** null = no data yet (no finished order / no offer). */
    value: number | null;
    /** The next level's target (their own level's at Top Rated). */
    target: number;
    isMet: boolean;
    targets: Record<'LEVEL_1' | 'LEVEL_2' | 'TOP_RATED', number>;
  }>;
}

/** Each level's six targets (Level 0 needs nothing), as an admin set them. */
export type LevelTargetTable = Record<'LEVEL_1' | 'LEVEL_2' | 'TOP_RATED', Record<LevelMetricKey, number>>;

/** A row of the Levels tab (GET /partner-leveling/partners). */
export interface LevelPartnerRow {
  partnerId: string;
  userId: string;
  name: string;
  mobileNumber: string;
  profilePhoto: string | null;
  level: PartnerLevel;
  isLevelLocked: boolean;
  levelLockReason: string | null;
  rating: number;
  totalCompletedOrders: number;
  /** false = working from before KYC, inside the grace period ("KYC pending"). Older backends leave it out. */
  isKycApproved?: boolean;
}

/** GET /partner-leveling/stats. */
export interface LevelStats {
  totalPartners: number;
  distribution: Record<PartnerLevel, number>;
}

export type PayoutMethod = 'BKASH' | 'NAGAD' | 'BANK';
export type WithdrawalStatus = 'PENDING' | 'PAID' | 'REJECTED' | 'CANCELLED';

/** The withdraw card (part of GET /partner-wallet/me/earnings). */
export interface PartnerWalletCard {
  /** The wallet itself; negative = a due. */
  balance: number;
  availableForWithdrawal: number;
  /** Online credits still in their clearance period. */
  pendingClearance: number;
  /** Asked for and held, waiting for an admin. */
  pendingWithdrawal: number;
  withdrawn: number;
  minWithdrawal: number;
  /** Days an online credit waits before it can be withdrawn. */
  clearanceDays: number;
  /** Everything that is theirs now, held online money included (0 with a due). Older servers leave it out. */
  totalBalance?: number;
  /** When the held money becomes withdrawable, earliest first. */
  upcomingClearances?: Array<{ amount: number; availableAt: string }>;
}

export interface WithdrawalRequest {
  id: string;
  amount: number | string;
  method: PayoutMethod;
  accountNumber: string;
  accountName: string;
  bankName: string | null;
  branchName: string | null;
  status: WithdrawalStatus;
  transactionRef: string | null;
  reviewNote: string | null;
  reviewedAt: string | null;
  createdAt: string;
  /** Admin list only. */
  partner?: {
    id: string;
    companyName: string | null;
    walletBalance: number | string;
    user: { id: string; name: string | null; username: string | null; mobileNumber: string };
  };
}

export interface NewWithdrawal {
  amount: number;
  method: PayoutMethod;
  accountNumber: string;
  accountName: string;
  bankName?: string;
  branchName?: string;
}

/** GET /admin/earnings: the platform's commission income. */
export interface AdminEarningsReport {
  summary: {
    commissionTotal: number;
    thisMonth: number;
    lastMonth: number;
    completedOrders: number;
    /** Everything clients were billed on completed orders. */
    billedTotal: number;
    averageCommissionPercent: number;
    /** Commission of cash jobs (comes in as partners pay their dues). */
    cashCommission: number;
    /** Commission of online jobs (kept from the online payment). */
    onlineCommission: number;
    partnerTips: number;
    expectedCommission: number;
    activeOrders: number;
    approvedCosts: number;
    commissionReducedByCosts: number;
  };
  wallets: {
    duesReceivable: number;
    partnersWithDue: number;
    partnerBalances: number;
    partnersWithBalance: number;
    pendingWithdrawals: number;
    pendingWithdrawalCount: number;
    paidOut: number;
  };
  /** Oldest first; month is "YYYY-MM". */
  monthly: Array<{ month: string; orders: number; billed: number; commission: number }>;
  /** Highest commission first. */
  partners: Array<{
    partnerId: string;
    userId: string;
    name: string;
    mobileNumber: string;
    commissionRate: number;
    walletBalance: number;
    orders: number;
    billed: number;
    commission: number;
    thisMonth: number;
  }>;
}

/** GET /admin/dues: partners who owe the platform (cash jobs' commission), largest first. */
export interface DueList {
  totalDue: number;
  count: number;
  /** The daily run reminds anyone not reminded for this many days. */
  reminderIntervalDays: number;
  isAutoReminderOn: boolean;
  partners: Array<{
    partnerId: string;
    userId: string;
    name: string;
    mobileNumber: string;
    profilePhoto: string | null;
    accountStatus: string;
    dueAmount: number;
    /** Gets no new orders until the due is paid. */
    isBlocked: boolean;
    commissionRate: number;
    lastReminderAt: string | null;
    lastReminderWasAutomatic: boolean | null;
    reminderCount: number;
  }>;
}
