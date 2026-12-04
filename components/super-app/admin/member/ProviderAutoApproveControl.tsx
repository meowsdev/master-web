'use client';

import { useSetProviderAutoApprove } from '@/hooks/useAdminMember';
import { Section } from './MemberParts';

/*
 * Admin's toggle on a provider (off by default). On: this provider's and their technicians' Hold / Cancel requests and
 * the job costs written at Work Complete / Cancel / Revision Done are approved on their own when no admin answers
 * within an hour (payment and commission settled the same way). Off: they wait until an admin approves them.
 * Every staff member who opens the panel sees it; only an admin changes it.
 */
export function ProviderAutoApproveControl({ adminId, memberId, isOn, canChange }: { adminId: string; memberId: string; isOn: boolean; canChange: boolean }) {
  const save = useSetProviderAutoApprove(adminId, memberId);

  return (
    <Section title="অটো-অনুমোদন">
      <div className="flex items-center justify-between gap-[12px]">
        <span className="flex flex-col">
          <span className="text-[14px] font-semibold text-ink">১ ঘণ্টা পর নিজে থেকে অনুমোদন</span>
          <span className="text-[12px] font-medium leading-relaxed text-muted">
            {isOn
              ? 'চালু · Hold/Cancel অনুরোধ আর খরচ ১ ঘণ্টার মধ্যে কেউ উত্তর না দিলে নিজে থেকে অনুমোদন হবে।'
              : 'বন্ধ · Admin রিভিউ করে অনুমোদন দিলে তবেই হবে।'}
          </span>
        </span>
        {canChange && (
          <button
            type="button"
            role="switch"
            aria-checked={isOn}
            aria-label="Auto-approve after an hour"
            disabled={save.isPending}
            onClick={() => save.mutate(!isOn)}
            className="relative h-[22px] w-[40px] shrink-0 cursor-pointer rounded-full transition-colors disabled:cursor-not-allowed disabled:opacity-50"
            title={isOn ? 'চাপলে অটো-অনুমোদন বন্ধ হবে' : 'চাপলে অটো-অনুমোদন চালু হবে'}
          >
            <span className={`absolute inset-0 rounded-full ${isOn ? 'bg-primary' : 'bg-muted/40'}`} />
            <span className={`absolute top-[3px] size-[16px] rounded-full bg-white shadow transition-all ${isOn ? 'left-[21px]' : 'left-[3px]'}`} />
          </button>
        )}
      </div>
    </Section>
  );
}
