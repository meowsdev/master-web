import { Order } from '@/types/order.types';
import { avatarTone } from '@/lib/avatar-tone';

/** The ordering customer's photo, or their initial on their brand colour. */
export function CustomerAvatar({ order, sizeClass = 'size-[44px]' }: { order: Order; sizeClass?: string }) {
  const customer = order.customer?.user;
  return (
    <span className={`flex ${sizeClass} shrink-0 items-center justify-center overflow-hidden rounded-full text-[18px] font-semibold ${avatarTone(order.customer?.id ?? customer?.name)}`}>
      {customer?.profilePhoto ? (
        // eslint-disable-next-line @next/next/no-img-element -- photo URLs come from arbitrary upload hosts
        <img src={customer.profilePhoto} alt="" className="size-full object-cover" />
      ) : (
        (customer?.name ?? '?').charAt(0).toUpperCase()
      )}
    </span>
  );
}
