'use client';

import { useQuery } from '@tanstack/react-query';
import { useMySupportThread } from '@/hooks/useSupportChat';
import { COMPANY_PROFILE_QUERY_KEY, companyProfileService } from '@/services/company-profile.service';
import { supportMessagePreview } from '@/lib/support-message';

interface SupportChatRowProps {
  /** null for a visitor who is not logged in: the row shows, with no messages or unread count. */
  userId: string | null;
  isActive: boolean;
  onOpen: () => void;
}

const formatDay = (isoDate: string) => {
  const date = new Date(isoDate);
  const isToday = date.toDateString() === new Date().toDateString();
  return isToday ? date.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' }) : date.toLocaleDateString('en-GB', { day: '2-digit', month: 'short' });
};

/*
 * The platform's support team as a chat of its own, pinned above every other chat like a WhatsApp
 * pinned chat. It sits outside the search and the filter chips, so it is on top in every category.
 */
export function SupportChatRow({ userId, isActive, onOpen }: SupportChatRowProps) {
  const { data: support } = useMySupportThread(userId ?? '', userId !== null);
  const unreadCount = support?.unreadCount ?? 0;
  const lastMessage = support?.lastMessage ?? null;
  // The logo the admin uploads on the Company Profile; until there is one (or if it fails to load), the green "S".
  const { data: company } = useQuery({
    queryKey: COMPANY_PROFILE_QUERY_KEY,
    queryFn: companyProfileService.get,
    staleTime: 5 * 60 * 1000,
    retry: 1,
  });
  const logoUrl = company?.logoUrl || null;

  return (
    <button
      type="button"
      onClick={onOpen}
      aria-current={isActive ? 'page' : undefined}
      className={`flex w-full cursor-pointer items-center gap-[12px] rounded-[12px] p-[10px] text-left transition-colors ${isActive ? 'bg-surface' : 'hover:bg-surface/60'}`}
    >
      {logoUrl ? (
        // eslint-disable-next-line @next/next/no-img-element -- logo URLs come from arbitrary upload hosts
        <img src={logoUrl} alt="" className="size-[44px] shrink-0 rounded-full bg-white object-cover" />
      ) : (
        <span className="flex size-[44px] shrink-0 items-center justify-center rounded-full bg-primary text-[18px] font-semibold text-white">S</span>
      )}
      <span className="flex min-w-0 flex-1 flex-col">
        <span className="flex items-center justify-between gap-[8px]">
          <span className={`truncate text-[15px] tracking-[-0.3px] text-ink ${unreadCount > 0 ? 'font-bold' : 'font-semibold'}`}>Support</span>
          {lastMessage && <time className={`shrink-0 text-[12px] font-medium ${unreadCount > 0 ? 'text-brand-red' : 'text-muted'}`}>{formatDay(lastMessage.createdAt)}</time>}
        </span>
        <span className="flex items-center justify-between gap-[8px]">
          <span className={`truncate text-[13px] ${unreadCount > 0 ? 'font-semibold text-ink' : 'font-medium text-muted'}`}>{supportMessagePreview(lastMessage) ?? 'Chat with our team'}</span>
          {unreadCount > 0 && (
            <span className="btn-warm flex min-w-[20px] shrink-0 items-center justify-center rounded-full px-[6px] py-[1px] text-[12px] font-bold text-white">{unreadCount}</span>
          )}
        </span>
      </span>
    </button>
  );
}
