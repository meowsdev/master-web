import { Order } from '@/types/order.types';
import { avatarTone } from '@/lib/avatar-tone';

/** The ordering client's photo, or their initial on their brand colour. */
export function ClientAvatar({ order, sizeClass = 'size-[44px]' }: { order: Order; sizeClass?: string }) {
  const client = order.client?.user;
  return (
    <span className={`flex ${sizeClass} shrink-0 items-center justify-center overflow-hidden rounded-full text-[18px] font-semibold ${avatarTone(order.client?.id ?? client?.name)}`}>
      {client?.profilePhoto ? (
        // eslint-disable-next-line @next/next/no-img-element -- photo URLs come from arbitrary upload hosts
        <img src={client.profilePhoto} alt="" className="size-full object-cover" />
      ) : (
        (client?.name ?? '?').charAt(0).toUpperCase()
      )}
    </span>
  );
}
