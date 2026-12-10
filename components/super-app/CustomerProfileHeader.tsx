'use client';

import { HugeiconsIcon } from '@hugeicons/react';
import { avatarTone } from '@/lib/avatar-tone';
import { PlusSignIcon } from '@hugeicons/core-free-icons';
import { VerifiedMark } from './VerifiedMark';
import { useQuery } from '@tanstack/react-query';
import { ordersService } from '@/services/orders.service';
import { Order, OrderStatus } from '@/types/order.types';
import { User } from '@/types/auth.types';
import { formatTaka } from '@/components/modals/place-order/format-taka';
import { useCustomerDue } from '@/hooks/useCustomerDue';
import { CustomerDueButton } from './customer/CustomerDueButton';
import { MyRatingButton } from './reviews/MyRatingButton';
import { ProfileTrigger } from './ProfileTrigger';

interface CustomerProfileHeaderProps {
  user: User;
  onStartNewOrder: () => void;
}

/*
 * Signed-in customers see themselves where the brand row used to be:
 * name, rating and how many orders were completed, plus a shortcut to start a new order.
 */
export function CustomerProfileHeader({ user, onStartNewOrder }: CustomerProfileHeaderProps) {
  // Same key as OrdersDrawer / useServicesFilter, so this reuses their cache instead of refetching.
  const { data: orders = [] } = useQuery<Order[]>({
    queryKey: ['my-orders-drawer', user.id],
    queryFn: () => ordersService.getOrders(),
    staleTime: 10000,
  });

  const completedCount = orders.filter((order) => order.orderStatus === OrderStatus.COMPLETED).length;
  // What they still owe on their running orders, shown like a provider's due (owner, 2026-12-10).
  const { dueAmount, isLoaded: isDueLoaded } = useCustomerDue(user.id);
  const hasDue = dueAmount > 0;
  // Average of the ratings providers gave; "New" before the first one rather than inventing a number.
  const storedRating = Number(user.customerProfile?.rating) || 0;

  return (
    <div className="flex items-center justify-between">
      <div className="flex min-w-0 items-center gap-[10px]">
        <ProfileTrigger className="shrink-0">
          <ProfileAvatar user={user} />
        </ProfileTrigger>
        <div className="flex min-w-0 flex-col">
          <div className="flex items-center gap-[8px]">
            <ProfileTrigger className="min-w-0 truncate text-[16px] font-semibold tracking-[-0.32px] text-ink">
              {user.name || 'My account'}
            </ProfileTrigger>
            {/* Opens "আমার রিভিউ": what each provider said about this customer. */}
            <MyRatingButton userId={user.id} role="CUSTOMER" storedRating={storedRating} />
          </div>
          <span className="flex items-center gap-[6px] text-[12px] font-medium text-muted">
            <span className="flex items-center gap-[4px]">
              <VerifiedMark size={18} />
              {completedCount}+ Completed
            </span>
            {/* The same white pill a provider has: what the platform is still owed for their orders. */}
            {isDueLoaded && hasDue && (
              <span className="flex shrink-0 items-center gap-[5px] rounded-[8px] bg-white px-[8px] py-[1px] text-[14px] font-semibold leading-[20px] text-ink" title="আপনার অর্ডারের বাকি টাকা">
                {formatTaka(dueAmount)}
                <span className="rounded-full border border-ink/40 px-[6px] text-[11px] leading-[15px]">Due</span>
              </span>
            )}
          </span>
        </div>
      </div>

      {/*
       * The same spot, one of two, exactly as a provider's header works (owner, 2026-12-10): Pay Now while
       * something is due, otherwise the + that starts a new order. Nothing until the due has answered, so the +
       * never flashes first for a customer who owes money.
       */}
      <div className="flex shrink-0 items-center gap-[8px]">
        {isDueLoaded && (hasDue ? (
          <CustomerDueButton userId={user.id} />
        ) : (
          <button
            type="button"
            onClick={onStartNewOrder}
            title="Start a new order"
            aria-label="Start a new order"
            // No btn-raised here: this + has no white border, only btn-warm's own soft pink shadow.
            className="btn-warm flex size-[44px] shrink-0 cursor-pointer items-center justify-center rounded-full text-white transition-transform hover:scale-105"
          >
            <HugeiconsIcon icon={PlusSignIcon} size={22} strokeWidth={2.5} />
          </button>
        ))}
      </div>
    </div>
  );
}

/** Profile photo when the customer has one, otherwise their initial on the brand green. */
function ProfileAvatar({ user }: { user: User }) {
  if (user.profilePhoto) {
    // eslint-disable-next-line @next/next/no-img-element -- photo URLs come from arbitrary upload hosts
    return <img src={user.profilePhoto} alt="" className="size-[44px] shrink-0 rounded-full object-cover" />;
  }
  return (
    <span className={`flex size-[44px] shrink-0 items-center justify-center rounded-full text-[18px] font-semibold ${avatarTone(user.id)}`}>
      {(user.name || '?').charAt(0).toUpperCase()}
    </span>
  );
}
