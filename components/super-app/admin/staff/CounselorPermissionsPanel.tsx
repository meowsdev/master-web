'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { SidePanelShell } from '@/components/modals/SidePanelShell';
import { LoadingState } from '@/components/ui/BrandLoader';
import { CounselorPermissionKey, CounselorPermissions } from '@/lib/roles';
import { counselorPermissionsService } from '@/services/counselor-permissions.service';

/** Every switch, grouped the way the admin's own screens are, in the words the admin sees there. */
const GROUPS: Array<{ title: string; items: Array<{ key: CounselorPermissionKey; label: string; hint: string }> }> = [
  {
    title: 'অর্ডার',
    items: [
      { key: 'canCreateOrders', label: 'নতুন অর্ডার তৈরি', hint: 'কাস্টমারের জন্য অর্ডার বানানো (+ বাটন)' },
      { key: 'canAssignOrders', label: 'প্রোভাইডারকে অর্ডার দেওয়া ও বদলানো', hint: 'Send to a provider, দেরিতে পার্টনার বদল' },
      { key: 'canHoldOrders', label: 'অর্ডার Hold / Resume', hint: 'কারণসহ অর্ডার থামানো, আবার চালু, লিগ্যাল' },
      { key: 'canChangeOrderStatus', label: 'অর্ডারের স্ট্যাটাস বদল', hint: 'যেকোনো স্ট্যাটাস সেট, Hold/Cancel অনুরোধের সিদ্ধান্ত' },
      { key: 'canSendToRevision', label: 'রিভিশনে পাঠানো', hint: 'কমপ্লিট অর্ডার ৭ দিনের মধ্যে ফেরত পাঠানো' },
      { key: 'canReviewExpenses', label: 'কাজের খরচ রিভিউ', hint: 'পার্টসের খরচ বদলানো ও অ্যাপ্রুভ' },
      { key: 'canIssueQuotations', label: 'কোটেশন', hint: 'কোটেশন অর্ডার তৈরি ও দাম বদল' },
      { key: 'canHandoverOrders', label: 'অন্য কাউন্সেলরকে অর্ডার হ্যান্ডওভার', hint: 'অর্ডারের দায়িত্ব আরেকজন কাউন্সেলরকে দেওয়া' },
    ],
  },
  {
    title: 'পার্টনার ও কাস্টমার',
    items: [
      { key: 'canChatWithMembers', label: 'সাপোর্ট চ্যাট ও কল', hint: 'Providers / Technicians / Customers ট্যাব, সাপোর্ট কল রিং হবে' },
      { key: 'canViewMemberDetails', label: 'মেম্বারের ডিটেইলস দেখা', hint: 'অর্ডার, রিভিউ, রিস্ট্রিক্ট' },
      { key: 'canAddMembers', label: 'নতুন মেম্বার যোগ', hint: 'প্রোভাইডার, টেকনিশিয়ান, কাস্টমার যোগ' },
      { key: 'canBanMembers', label: 'ব্যান / আনব্যান', hint: 'মেম্বার ব্লক ও ব্যান' },
      { key: 'canManageTechnicians', label: 'টেকনিশিয়ান পরিচালনা', hint: 'টেকনিশিয়ান যোগ, অন্য প্রোভাইডারে সরানো, অর্ডারে বসানো' },
      { key: 'canSeePhoneNumbers', label: 'পুরো ফোন নম্বর দেখা', hint: 'বন্ধ থাকলে নম্বরের কিছু অংশ লুকানো থাকে' },
      { key: 'canModerateReviews', label: 'রিভিউ লুকানো / দেখানো', hint: 'কাস্টমারের রিভিউ মডারেশন' },
    ],
  },
  {
    title: 'ভেরিফিকেশন ও লেভেল',
    items: [
      { key: 'canViewKyc', label: 'KYC দেখা', hint: 'NID ছবি, পরিবারের নম্বর' },
      { key: 'canReviewKyc', label: 'KYC অ্যাপ্রুভ / রিজেক্ট', hint: 'প্রোভাইডার ভেরিফাই করা, শর্তাবলি' },
      { key: 'canViewLevels', label: 'লেভেল দেখা', hint: 'প্রোভাইডারদের লেভেল, টার্গেট, সময়ানুবর্তিতা' },
      { key: 'canManageLevels', label: 'লেভেল পরিচালনা', hint: 'টার্গেট বদল, হাতে লেভেল দেওয়া, অর্ডার বণ্টনের নিয়ম' },
    ],
  },
  {
    title: 'টাকা',
    items: [
      { key: 'canManagePayouts', label: 'উইথড্র পরিচালনা', hint: 'প্রোভাইডারের উইথড্র Paid / Reject' },
      { key: 'canManageDues', label: 'ডিউ পরিচালনা', hint: 'কার কত বাকি, রিমাইন্ডার' },
      { key: 'canViewEarnings', label: 'আয় দেখা', hint: 'প্ল্যাটফর্মের কমিশন আয়' },
      { key: 'canSetCommission', label: 'কমিশন সেট', hint: 'প্রোভাইডারের কমিশন, অটো-অ্যাপ্রুভ, প্ল্যাটফর্মের রেট' },
    ],
  },
  {
    title: 'অ্যাপ ও কোম্পানি',
    items: [
      { key: 'canManageServices', label: 'সার্ভিস পরিচালনা', hint: 'সার্ভিস ও মেইন সার্ভিস তৈরি / এডিট' },
      { key: 'canSendBroadcasts', label: 'সবাইকে মেসেজ', hint: 'অফার ও নোটিশ পাঠানো' },
      { key: 'canManageWelcomeBanner', label: 'ওয়েলকাম ব্যানার', hint: 'লগআউট অবস্থার ব্যানারের স্লাইড' },
      { key: 'canEditCompanyProfile', label: 'কোম্পানি প্রোফাইল', hint: 'About Us, কোম্পানির রিভিউ, Custom কার্ডের লেখা' },
    ],
  },
];

/*
 * Admin, in the Staff tab: what every counselor may do, one switch each. A counselor always sees every order and its
 * chat; each switch adds one part of the admin's work (its tab or buttons appear for them, and the server allows it).
 * Saved at once; counselors see the change within a minute. Managing staff and these switches stay admin-only.
 */
export function CounselorPermissionsPanel({ adminId, onClose }: { adminId: string; onClose: () => void }) {
  const queryClient = useQueryClient();
  const key = ['counselor-permissions-admin', adminId];
  const { data: permissions, isLoading } = useQuery({ queryKey: key, queryFn: counselorPermissionsService.get });

  const save = useMutation({
    mutationFn: (change: CounselorPermissions) => counselorPermissionsService.update(change),
    onMutate: async (change) => {
      await queryClient.cancelQueries({ queryKey: key });
      const before = queryClient.getQueryData<CounselorPermissions>(key);
      queryClient.setQueryData<CounselorPermissions>(key, { ...before, ...change });
      return { before };
    },
    onError: (_error, _change, context) => {
      queryClient.setQueryData(key, context?.before);
      toast.error('পারমিশন সেভ হয়নি, আবার চেষ্টা করুন');
    },
    onSuccess: (saved) => queryClient.setQueryData(key, saved),
  });

  const onCount = permissions ? Object.values(permissions).filter(Boolean).length : 0;

  return (
    <SidePanelShell title="কাউন্সেলরের পারমিশন" onClose={onClose}>
      <p className="mb-[12px] text-[13px] font-medium leading-relaxed text-muted">
        সব কাউন্সেলরের জন্য একই নিয়ম। সব অর্ডার ও তার চ্যাট তারা সবসময় দেখেন; নিচে যেটা চালু করবেন, সেই কাজের ট্যাব ও বাটন তারা পাবেন। বন্ধ
        করলে সেটা তাদের কাছ থেকে লুকিয়ে যাবে এবং সার্ভারও আটকে দেবে। স্টাফ পরিচালনা ও এই পারমিশন শুধু অ্যাডমিনের।
      </p>
      {isLoading && <LoadingState />}
      {permissions && (
        <>
          <p className="mb-[8px] text-[13px] font-semibold text-ink">চালু আছে: {onCount}টি</p>
          {GROUPS.map((group) => (
            <section key={group.title} className="mb-[12px] overflow-hidden rounded-[14px] border border-line bg-white">
              <p className="px-[14px] pb-[4px] pt-[12px] text-[12px] font-semibold text-muted">{group.title}</p>
              {group.items.map((item) => {
                const isOn = permissions[item.key] === true;
                return (
                  <label key={item.key} className="flex cursor-pointer items-center gap-[12px] border-t border-line px-[14px] py-[10px] first-of-type:border-t-0">
                    <span className="flex min-w-0 flex-1 flex-col">
                      <span className="text-[14px] font-semibold text-ink">{item.label}</span>
                      <span className="text-[12px] font-medium text-muted">{item.hint}</span>
                    </span>
                    <button
                      type="button"
                      role="switch"
                      aria-checked={isOn}
                      aria-label={item.label}
                      onClick={() => save.mutate({ [item.key]: !isOn })}
                      className={`relative h-[22px] w-[40px] shrink-0 cursor-pointer rounded-full transition-colors ${isOn ? 'bg-primary' : 'bg-muted/40'}`}
                    >
                      <span className={`absolute top-[3px] size-[16px] rounded-full bg-white shadow transition-all ${isOn ? 'left-[21px]' : 'left-[3px]'}`} />
                    </button>
                  </label>
                );
              })}
            </section>
          ))}
        </>
      )}
    </SidePanelShell>
  );
}
