/** TEXT, or a voice message / photo / PDF (fileUrl). Older messages have no type: TEXT. */
export type SupportMessageType = 'TEXT' | 'AUDIO' | 'IMAGE' | 'FILE' | 'CALL';

/** What to send: words, or an uploaded file with a caption (photo) or its name (PDF). */
export interface SendSupportMessageInput {
  text?: string;
  type?: SupportMessageType;
  fileUrl?: string;
}

/** Who a staff member can write to: one list per kind. */
export type SupportMemberRole = 'PROVIDER' | 'TECHNICIAN' | 'CUSTOMER';

/** One row of the staff directory: a provider or customer and the state of their support thread. */
export interface SupportDirectoryEntry {
  id: string;
  name: string | null;
  username: string | null;
  /** Staff only: the backend never sends numbers to anyone else. */
  mobileNumber?: string;
  profilePhoto: string | null;
  /** PROVIDER or TECHNICIAN in the providers list. */
  role: string;
  status: 'ACTIVE' | 'INACTIVE' | 'SUSPENDED' | 'BANNED';
  isRestricted: boolean;
  /**
   * Providers list only: their verification. REQUEST = sent and waiting for an admin; NOT_SENT = never sent. A customer
   * who sent one to become a provider is in the providers list too, as a REQUEST.
   */
  kycStatus?: 'APPROVED' | 'REQUEST' | 'REJECTED' | 'NOT_SENT';
  kycSubmittedAt?: string | null;
  /** Providers list only: a company employee ("Permanent" tag). */
  isCompanyEmployee?: boolean;
  /** Customers and technicians: where they live (may be empty). */
  districtId?: number | null;
  upazilaId?: number | null;
  /** Providers list only: the areas they work in. */
  serviceAreas?: { districtId: number; upazilaId: number }[];
  threadId: string | null;
  lastMessage: { text: string; type?: SupportMessageType; createdAt: string } | null;
  unreadCount: number;
  /** The staff member handling this thread now (support lock); null or missing = free. */
  handler?: SupportHandler;
}

/** Who is handling a support thread now. */
export type SupportHandler = { id: string; name: string | null } | null;

export interface SupportLock {
  handler: SupportHandler;
  /** true when the viewer holds it (they may write and call). */
  isMine: boolean;
}

export interface SupportMessage {
  id: string;
  text: string;
  type?: SupportMessageType;
  fileUrl?: string | null;
  createdAt: string;
  /** true = written by the platform's staff, false = by the provider/customer. */
  fromSupport: boolean;
}

export interface MySupportThread {
  threadId: string | null;
  unreadCount: number;
  lastMessage: { text: string; type?: SupportMessageType; createdAt: string } | null;
}

/**
 * The chat ticks of a support thread: how far the **other** side has read it. A member only ever learns that
 * "Support" has read, never which staff member.
 */
export interface SupportReadState {
  otherReadAt: string | null;
}

/** Socket `supportNotification`: a new support message for me (staff: from a member; member: from Support). */
export interface SupportNotification {
  threadId: string;
  messageId: string;
  fromSupport: boolean;
  /** Staff only. */
  memberId?: string;
  memberName?: string | null;
  memberRole?: string;
  preview: string;
  createdAt: string;
}

/** Staff: unread member messages per list (rail tab). */
export interface SupportUnread {
  PROVIDER: number;
  TECHNICIAN: number;
  CUSTOMER: number;
  total: number;
}
