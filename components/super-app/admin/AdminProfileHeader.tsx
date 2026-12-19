import { HugeiconsIcon } from '@hugeicons/react';
import { avatarTone } from '@/lib/avatar-tone';
import { PlusSignIcon } from '@hugeicons/core-free-icons';
import { User } from '@/types/auth.types';
import { ProfileTrigger } from '../ProfileTrigger';
import { PlusMenuButton, PlusMenuItem } from '../PlusMenuButton';
import { useT } from '@/lib/i18n';

const ROLE_BADGE: Record<string, string> = { ADMIN: 'Admin', MANAGER: 'Manager', SUPPORT: 'Support', HR: 'HR', COUNSELOR: 'Counselor' };

/* A staff member's header in the sidebar: photo, name and their role badge. No due and no Pay button: staff hold no wallet. */
export function AdminProfileHeader({ user }: { user: User }) {
  const t = useT();
  return (
    <ProfileTrigger className="flex min-w-0 items-center gap-[10px]">
      {user.profilePhoto ? (
        // eslint-disable-next-line @next/next/no-img-element -- photo URLs come from arbitrary upload hosts
        <img src={user.profilePhoto} alt="" className="size-[44px] shrink-0 rounded-full object-cover" />
      ) : (
        <span className={`flex size-[44px] shrink-0 items-center justify-center rounded-full text-[18px] font-semibold ${avatarTone(user.id)}`}>
          {(user.name || '?').charAt(0).toUpperCase()}
        </span>
      )}
      <div className="flex min-w-0 flex-col">
        <span className="truncate text-[15px] font-semibold tracking-[-0.3px] text-ink">{user.name || t(ROLE_BADGE[user.role] ?? '') || t('Staff')}</span>
        <span className="w-fit rounded-full bg-ink px-[8px] py-[1px] text-[11px] font-semibold text-white">{t(ROLE_BADGE[user.role] ?? user.role)}</span>
      </div>
    </ProfileTrigger>
  );
}

/**
 * The top of every staff sidebar (Orders, Services, member chats, Staff): the profile header and, when the tab has
 * one, the green + on the right. One component, so the tabs cannot drift apart in size or colour.
 */
export function StaffSidebarHeader({
  user,
  action,
}: {
  user: User;
  action?: {
    label: string;
    onClick: () => void;
    /** A choice instead of one action, e.g. New order or Quotation. */
    menu?: PlusMenuItem[];
    /** warm: the + that creates an order, in the client's new-order look (pink → red, no border). */
    tone?: 'primary' | 'warm';
  };
}) {
  const t = useT();
  return (
    <div className="flex items-center justify-between">
      <AdminProfileHeader user={user} />
      {action?.menu ? (
        <PlusMenuButton items={action.menu} label={action.label} tone={action.tone} />
      ) : action && (
        <button
          type="button"
          onClick={action.onClick}
          title={t(action.label)}
          aria-label={t(action.label)}
          className={`flex size-[44px] shrink-0 cursor-pointer items-center justify-center rounded-full text-white transition-transform hover:scale-105 ${action.tone === 'warm' ? 'btn-warm' : 'btn-raised bg-primary'}`}
        >
          <HugeiconsIcon icon={PlusSignIcon} size={22} strokeWidth={2.5} />
        </button>
      )}
    </div>
  );
}
