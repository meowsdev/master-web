'use client';

import { HugeiconsIcon } from '@hugeicons/react';
import { Location01Icon } from '@hugeicons/core-free-icons';
import { useAreaNotCoveredStore } from '@/lib/area-not-covered';

/*
 * Shown when an order could not be placed because no partner covers that area for that service yet. The request
 * was kept: staff see it in the Orders list's Unserved chip and tell the client once the area is covered.
 */
export function AreaNotCoveredDialog() {
  const audience = useAreaNotCoveredStore((state) => state.audience);
  const hide = useAreaNotCoveredStore((state) => state.hide);
  if (!audience) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-[16px]">
      <div role="dialog" aria-label="Area not covered yet" className="w-full max-w-[360px] rounded-[16px] bg-white p-[20px] text-center text-ink shadow-xl">
        <div className="mx-auto flex h-[48px] w-[48px] items-center justify-center rounded-full bg-secondary text-primary">
          <HugeiconsIcon icon={Location01Icon} size={24} strokeWidth={1.8} />
        </div>
<<<<<<< Updated upstream
        <h3 className="mt-[12px] text-[16px] font-semibold">আপনার এলাকা এখনো কভার হয়নি</h3>
        {audience === 'client' ? (
          <p className="mt-[6px] text-[14px] font-medium text-muted">
            এই এলাকায় এখনো এই সার্ভিসের কোনো পার্টনার নেই, তাই অর্ডারটি এখন নেওয়া যাচ্ছে না। আপনার request আমরা রেখে দিয়েছি, খুব তাড়াতাড়ি আপনার এলাকা কভার করে আপনাকে জানাব।
          </p>
        ) : (
          <p className="mt-[6px] text-[14px] font-medium text-muted">
            এই এলাকায় এই সার্ভিসের কোনো পার্টনার নেই, তাই অর্ডার তৈরি হয়নি। Request টি Orders লিস্টের &quot;Unserved&quot; এ রাখা হয়েছে।
=======
        <h3 className="mt-[12px] text-[16px] font-semibold">Your area is not covered yet</h3>
        {audience === 'client' ? (
          <p className="mt-[6px] text-[14px] font-medium text-muted">
            There is no partner for this service in this area yet, so the order cannot be taken right now. We have kept your request and will cover your area soon and let you know.
          </p>
        ) : (
          <p className="mt-[6px] text-[14px] font-medium text-muted">
            There is no partner for this service in this area, so no order was created. The request was put under &quot;Unserved&quot; in the Orders list.
>>>>>>> Stashed changes
          </p>
        )}
        <button type="button" onClick={hide} autoFocus className="mt-[16px] h-[40px] cursor-pointer rounded-[10px] bg-primary px-[24px] text-[14px] font-semibold text-white hover:bg-primary/90">
          OK
        </button>
      </div>
    </div>
  );
}
