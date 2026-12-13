'use client';

import { HugeiconsIcon } from '@hugeicons/react';
import { Briefcase01Icon, UserIcon, Wrench01Icon } from '@hugeicons/core-free-icons';
import { SwitchOption, SwitchPrompt, switchOptionKey } from './useSwitchAccount';

const TEXT: Record<Exclude<SwitchPrompt, 'CHOOSE'>, { title: string; body: string; yes: string; no: string; isPartner: boolean }> = {
  BECOME_PARTNER: {
<<<<<<< Updated upstream
    title: 'আপনি কি পার্টনার হতে চান?',
    body: 'একই নম্বরে পার্টনার হিসেবে কাজ করতে পারবেন। প্রথমে পরিচয় যাচাই (KYC) করতে হবে; এডমিন অনুমোদন দিলে Switch Account দিয়ে পার্টনার অ্যাকাউন্টে যেতে পারবেন। আপনার ক্লায়েন্ট অ্যাকাউন্ট যেমন আছে তেমনই থাকবে।',
    yes: 'হ্যাঁ, পার্টনার হতে চাই',
    no: 'না',
    isPartner: true,
  },
  TO_PARTNER: {
    title: 'পার্টনার অ্যাকাউন্টে যাবেন?',
    body: 'আপনার পার্টনারের অর্ডার, কাজ আর আয় দেখাবে। যেকোনো সময় আবার ক্লায়েন্টে ফিরতে পারবেন।',
    yes: 'পার্টনারে যান',
    no: 'থাক',
    isPartner: true,
  },
  TO_SPECIALIST: {
    title: 'স্পেশালিস্ট অ্যাকাউন্টে যাবেন?',
    body: 'আপনার পার্টনারের দেওয়া কাজগুলো দেখাবে। যেকোনো সময় আবার Switch Account দিয়ে অন্য অ্যাকাউন্টে যেতে পারবেন।',
    yes: 'স্পেশালিস্টে যান',
    no: 'থাক',
    isPartner: false,
  },
  TO_CLIENT: {
    title: 'ক্লায়েন্ট অ্যাকাউন্টে যাবেন?',
    body: 'ক্লায়েন্ট হিসেবে সার্ভিস অর্ডার করতে পারবেন। ক্লায়েন্টে থাকার সময় নতুন কাজের অফার আসবে না; চলমান কাজ দেখতে Switch Account দিয়ে আবার আগের অ্যাকাউন্টে ফিরুন।',
    yes: 'ক্লায়েন্টে যান',
    no: 'থাক',
=======
    title: 'Do you want to become a partner?',
    body: 'You can work as a partner on the same number. First your identity has to be verified (KYC); once an admin approves it you can move to the partner account with Switch Account. Your client account stays exactly as it is.',
    yes: 'Yes, I want to be a partner',
    no: 'No',
    isPartner: true,
  },
  TO_PARTNER: {
    title: 'Move to the partner account?',
    body: 'It shows your partner orders, work and income. You can go back to the client account at any time.',
    yes: 'Go to partner',
    no: 'Not now',
    isPartner: true,
  },
  TO_SPECIALIST: {
    title: 'Move to the specialist account?',
    body: 'It shows the jobs your partner gives you. You can move to another account at any time with Switch Account.',
    yes: 'Go to specialist',
    no: 'Not now',
    isPartner: false,
  },
  TO_CLIENT: {
    title: 'Move to the client account?',
    body: 'As a client you can order services. While you are in the client account no new job offers come in; to see running work, go back with Switch Account.',
    yes: 'Go to client',
    no: 'Not now',
>>>>>>> Stashed changes
    isPartner: false,
  },
};

/** A specialist who becomes a partner leaves their partner's team: said before they confirm. */
<<<<<<< Updated upstream
const SPECIALIST_TO_PARTNER = 'পার্টনার হলে আপনি আর আগের পার্টনারের স্পেশালিস্ট থাকবেন না, স্পেশালিস্ট অ্যাকাউন্টে আর ফেরা যাবে না। ক্লায়েন্ট অ্যাকাউন্ট থাকবে।';
=======
const SPECIALIST_TO_PARTNER = 'Once you become a partner you are no longer the specialist of your old partner, and you cannot go back to the specialist account. The client account stays.';
>>>>>>> Stashed changes

/* The one question Switch Account asks; nothing changes unless the person says yes. CHOOSE lists the sides. */
export function SwitchAccountDialog({
  prompt,
  isBusy,
  onConfirm,
  onCancel,
  options = [],
  onChoose,
  isSpecialist = false,
}: {
  prompt: SwitchPrompt;
  isBusy: boolean;
  onConfirm: () => void;
  onCancel: () => void;
  options?: SwitchOption[];
  onChoose?: (option: SwitchOption) => void;
  /** Still has a specialist side: switching to partner ends it, and the dialog says so. */
  isSpecialist?: boolean;
}) {
  if (prompt === 'CHOOSE') {
    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-[16px]" onClick={isBusy ? undefined : onCancel}>
        <div role="dialog" aria-modal="true" aria-label="Switch Account" className="w-full max-w-[340px] rounded-[16px] bg-white p-[20px] text-ink shadow-xl" onClick={(event) => event.stopPropagation()}>
          <h3 className="text-[17px] font-semibold">Switch Account</h3>
          <div className="mt-[14px] flex flex-col gap-[8px]">
            {options.map((option) => (
              <button key={switchOptionKey(option)} type="button" disabled={isBusy} onClick={() => onChoose?.(option)} className="h-[40px] cursor-pointer rounded-[10px] border border-chip bg-white text-[14px] font-semibold text-ink hover:bg-surface disabled:opacity-50">
                {option.label}
              </button>
            ))}
          </div>
        </div>
      </div>
    );
  }
  const base = TEXT[prompt];
  const text = prompt === 'TO_PARTNER' && isSpecialist ? { ...base, body: `${base.body} ${SPECIALIST_TO_PARTNER}` } : base;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-[16px]" onClick={isBusy ? undefined : onCancel}>
      <div role="dialog" aria-modal="true" aria-label={text.title} className="w-full max-w-[380px] rounded-[16px] bg-white p-[20px] text-ink shadow-xl" onClick={(event) => event.stopPropagation()}>
        <span className="flex size-[44px] items-center justify-center rounded-full bg-secondary text-primary">
          <HugeiconsIcon icon={text.isPartner ? Briefcase01Icon : prompt === 'TO_SPECIALIST' ? Wrench01Icon : UserIcon} size={22} />
        </span>
        <h3 className="mt-[12px] text-[17px] font-semibold">{text.title}</h3>
        <p className="mt-[6px] text-[13px] font-medium leading-relaxed text-muted">{text.body}</p>
        <div className="mt-[20px] flex gap-[10px]">
          <button type="button" disabled={isBusy} onClick={onCancel} className="h-[40px] flex-1 cursor-pointer rounded-[10px] border border-chip bg-white text-[14px] font-semibold text-ink hover:bg-surface disabled:opacity-50">
            {text.no}
          </button>
          <button type="button" disabled={isBusy} onClick={onConfirm} className="h-[40px] flex-1 cursor-pointer rounded-[10px] bg-primary text-[14px] font-semibold text-white hover:bg-primary/90 disabled:cursor-not-allowed disabled:bg-primary-disabled">
            {isBusy ? 'One moment...' : text.yes}
          </button>
        </div>
      </div>
    </div>
  );
}
