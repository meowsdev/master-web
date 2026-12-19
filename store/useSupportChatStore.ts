import { create } from 'zustand';
import { SupportMemberRole } from '@/types/support-chat.types';

/** The partner/client an admin has open in the support chat. */
export interface SelectedSupportMember {
  id: string;
  role: SupportMemberRole;
  name: string;
  /** "Partner", "Specialist" or "Client", shown under the name. */
  roleLabel: string;
  photo: string | null;
  /** The verification tick beside their name in the chat header: OTP (black) and paid (blue). */
  isVerified?: boolean;
  isPayVerified?: boolean;
  /** false = they have logged out, so the header's tick is faded. */
  isLoggedIn?: boolean;
  /** Connected right now: the blue dot on their picture in the chat header. */
  isOnline?: boolean;
}

interface SupportChatState {
  selected: SelectedSupportMember | null;
  select: (member: SelectedSupportMember) => void;
  /** Called on logout: the next person on this browser must not see who the last admin was talking to. */
  reset: () => void;
}

// Memory only (no persist): nothing about a conversation outlives the tab.
export const useSupportChatStore = create<SupportChatState>((set) => ({
  selected: null,
  select: (selected) => set({ selected }),
  reset: () => set({ selected: null }),
}));
