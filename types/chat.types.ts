export enum MessageType {
  TEXT = 'TEXT',
  IMAGE = 'IMAGE',
  VIDEO = 'VIDEO',
  AUDIO = 'AUDIO',
  FILE = 'FILE',
  OFFER = 'OFFER',
  SYSTEM = 'SYSTEM',
}

export enum ChatTabCategory {
  SERVICE = 'SERVICE',
  ORDER = 'ORDER',
  SUPPORT = 'SUPPORT',
}

export enum ChatFlowType {
  CLIENT_PARTNER = 'CLIENT_PARTNER',
  CLIENT_COUNSELOR = 'CLIENT_COUNSELOR',
  CLIENT_SUPPORT = 'CLIENT_SUPPORT',
}

export interface Message {
  id: string;
  sessionId: string;
  senderId: string;
  text?: string | null;
  fileUrl?: string | null;
  type: MessageType;
  isRead: boolean;
  isSend: boolean;
  createdAt: string;
  updatedAt: string;
  /** The order tab it belongs to (null: the General Chat tab). Sent by the backend; optional for older shapes. */
  orderId?: string | null;
  /** displayName: name, else @username, else a masked number like "017****4585". */
  sender?: {
    id: string;
    name?: string | null;
    username?: string | null;
    role?: string;
    displayName?: string;
  };
}

export interface ChatSession {
  id: string;
  clientId: string;
  counselorId?: string | null;
  partnerId?: string | null;
  clientProfileId: string;
  serviceId: string;
  /** The main service: one chat per client per main service. */
  categoryId?: string;
  tabCategory: ChatTabCategory;
  flowType: ChatFlowType;
  assignedAt?: string | null;
  createdAt: string;
  updatedAt: string;
  service?: {
    id: string;
    name: string;
    description?: string | null;
    basePrice?: number | string | null;
    durationMin?: number | null;
    category?: {
      id: string;
      name: string;
    } | null;
  };
  clientUser?: {
    id: string;
    name?: string | null;
    mobileNumber?: string;
    profilePhoto?: string | null;
    role?: string;
  };
  counselorUser?: {
    id: string;
    name?: string | null;
    mobileNumber?: string;
    profilePhoto?: string | null;
  };
  partnerUser?: {
    id: string;
    name?: string | null;
    mobileNumber?: string;
    profilePhoto?: string | null;
  };
  messages?: Message[];
  unreadCount?: number;
  lastMessage?: Message | null;
  _count?: {
    messages: number;
  };
}

/** GET /chat/unread: per order tab, the messages from others after this person's last read. */
export interface ChatUnread {
  orders: Record<string, { count: number; lastReadAt: string | null }>;
  total: number;
}

/** Socket `chatNotification`: a new message in a chat this person is a member of (never their own). */
export interface ChatNotification {
  messageId: string;
  conversationId: string;
  orderId: string | null;
  orderRef: string | null;
  serviceName: string | null;
  senderId: string;
  senderName: string | null;
  senderRole: string | null;
  type: MessageType;
  preview: string;
  createdAt: string;
}
