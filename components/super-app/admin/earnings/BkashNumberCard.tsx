'use client';

import { useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { Skeleton } from '@/components/ui/Skeleton';
import { useBkashNumber } from '@/hooks/useManualPayment';
import { manualPaymentService } from '@/services/manual-payment.service';

/** bKash's own pink, allowed for payment brand marks (master-web/CLAUDE.md). */
const BKASH = '#e2136e';

/*
 * Admin only: the bKash Personal number every client and partner is told to send money to, while there is no
 * payment gateway (owner, 2026-12-11). Changing it changes what the payment card shows everywhere at once; money
 * already sent to the old number is unaffected, it is checked and approved as usual.
 */
export function BkashNumberCard() {
  const queryClient = useQueryClient();
  const { data: saved, isLoading } = useBkashNumber();
  const [numberText, setNumberText] = useState<string | null>(null);
  const value = numberText ?? saved ?? '';
  const isValid = /^01\d{9}$/.test(value);

  const save = useMutation({
    mutationFn: () => manualPaymentService.setBkashNumber(value),
    onSuccess: (next) => {
      queryClient.setQueryData(['bkash-number'], next);
      setNumberText(null);
      toast.success(`The bKash number is now ${next}`);
    },
    onError: () => toast.error('It could not be saved, try again.'),
  });

  return (
    <div className="rounded-[12px] border border-line bg-white p-[14px]">
      <p className="text-[14px] font-semibold text-ink">
        bKash number for payments <span className="text-[12px] font-semibold" style={{ color: BKASH }}>· Personal</span>
      </p>
<<<<<<< Updated upstream
      <p className="mt-[2px] text-[12px] font-medium text-muted">ক্লায়েন্ট ও পার্টনার এই নাম্বারেই Send Money করবে।</p>
=======
      <p className="mt-[2px] text-[12px] font-medium text-muted">Clients and partners Send Money to this number.</p>
>>>>>>> Stashed changes

      {isLoading ? (
        <Skeleton className="mt-[12px] h-[40px] w-full" />
      ) : (
        <div className="mt-[12px] flex items-center gap-[8px]">
          <input
            inputMode="numeric"
            value={value}
            onChange={(event) => setNumberText(event.target.value.replace(/\D/g, '').slice(0, 11))}
            aria-label="bKash number"
            placeholder="01XXXXXXXXX"
            className="h-[40px] flex-1 rounded-[10px] border border-line px-[12px] text-[15px] font-semibold tracking-[0.5px] text-ink outline-none focus:border-primary"
          />
          <button
            type="button"
            disabled={!isValid || value === saved || save.isPending}
            onClick={() => save.mutate()}
            className="h-[40px] cursor-pointer rounded-[10px] bg-primary px-[16px] text-[14px] font-semibold text-white transition-colors hover:bg-primary/90 disabled:cursor-not-allowed disabled:bg-primary-disabled"
          >
            {save.isPending ? 'Saving...' : 'Save'}
          </button>
        </div>
      )}
      {!isValid && value.length > 0 && <p className="mt-[6px] text-[12px] font-medium text-[#d64545]">Write an 11-digit number, starting with 01.</p>}
    </div>
  );
}
