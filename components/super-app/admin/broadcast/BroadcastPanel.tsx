'use client';

import { useEffect, useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { HugeiconsIcon } from '@hugeicons/react';
import { Search01Icon } from '@hugeicons/core-free-icons';
import { SidePanelShell } from '@/components/modals/SidePanelShell';
import { fieldControlClass } from '@/components/modals/place-order/OrderField';
import { Broadcast, BroadcastAudience, BroadcastAudienceRole, BroadcastChannel, BroadcastPickMode, BroadcastVerification, broadcastService } from '@/services/broadcast.service';
import { ChipRow, filterChipClass } from '../../ChipRow';
import { UnderlineTabs } from '../../UnderlineTabs';
import { SupportAvatar } from '../../support/SupportAvatar';

import { LoadingState } from '@/components/ui/BrandLoader';
/** The two things an admin can send (owner, 2026-12-10): a notification (the bell) or a Support-chat message. */
const CHANNELS = [
  { id: 'NOTIFICATION', label: 'নোটিফিকেশন' },
  { id: 'MESSAGE', label: 'মেসেজ' },
] as const;
const MODES = [
  { id: 'NEW', label: 'নতুন' },
  { id: 'HISTORY', label: 'আগে পাঠানো' },
] as const;
const ROLES = [
  { id: 'CUSTOMER', label: 'Customers' },
  { id: 'PROVIDER', label: 'Providers' },
  { id: 'TECHNICIAN', label: 'Technicians' },
  { id: 'COUNSELOR', label: 'Counselors' },
  { id: 'STAFF', label: 'অফিস স্টাফ' },
  { id: 'ALL', label: 'সব মেম্বার' },
  { id: 'EVERYONE', label: 'সবাই (স্টাফসহ)' },
] as const;
const MAX_TITLE = 160;
const VERIFICATIONS = [
  { id: 'ALL', label: 'সবাই' },
  { id: 'VERIFIED', label: 'ভেরিফাইড' },
  { id: 'UNVERIFIED', label: 'নন-ভেরিফাইড' },
] as const;
const PICKS = [
  { id: 'ALL', label: 'সবাইকে' },
  { id: 'TOP', label: 'টপ কয়েকজন' },
  { id: 'SELECTED', label: 'বাছাই করে' },
] as const;
const WHEN = [
  { id: 'NOW', label: 'এখনই' },
  { id: 'LATER', label: 'সময় ঠিক করে' },
] as const;
const TOP_PRESETS = [5, 7, 10];
const MAX_MESSAGE = 2000;
const ROLE_WORD: Record<string, string> = {
  CUSTOMER: 'Customer',
  PROVIDER: 'Provider',
  TECHNICIAN: 'Technician',
  COUNSELOR: 'Counselor',
  ADMIN: 'Admin',
  MANAGER: 'Manager',
  SUPPORT: 'Support',
  HR: 'HR',
  STAFF: 'অফিস স্টাফ',
  ALL: 'সব মেম্বার',
  EVERYONE: 'সবাই',
};
const STATUS: Record<Broadcast['status'], { text: string; className: string }> = {
  SCHEDULED: { text: 'শিডিউল করা', className: 'text-[#b7791f]' },
  SENDING: { text: 'পাঠানো হচ্ছে', className: 'text-primary' },
  SENT: { text: 'পাঠানো হয়েছে', className: 'text-primary' },
  CANCELLED: { text: 'বাতিল', className: 'text-muted' },
  FAILED: { text: 'ব্যর্থ', className: 'text-[#d64545]' },
};

const dateTime = (iso: string) => new Date(iso).toLocaleString('bn-BD-u-nu-latn', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' });
/** "2026-12-05T14:30" for a datetime-local input, in the admin's own time. */
const toLocalInput = (date: Date) => new Date(date.getTime() - date.getTimezoneOffset() * 60_000).toISOString().slice(0, 16);
const apiError = (error: unknown, fallback: string) => {
  const message = (error as { response?: { data?: { message?: string | string[] } } })?.response?.data?.message;
  return (Array.isArray(message) ? message[0] : message) || fallback;
};

/** The search box waits a moment after typing before asking the server. */
function useDebounced<T>(value: T, ms = 300): T {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const timer = setTimeout(() => setDebounced(value), ms);
    return () => clearTimeout(timer);
  }, [value, ms]);
  return debounced;
}

/*
 * Admin: one message (an offer or a notice) to many people. Choose who (customers, providers, technicians or all;
 * verified or not; everyone, the top few by completed orders, or hand-picked; leave some out), see how many will get
 * it, write it, and send now or at a set time. In the app it lands in each person's Support chat; SMS waits until an
 * SMS gateway is set up.
 */
export function BroadcastPanel({ adminId, initialRole, onClose }: { adminId: string; initialRole: BroadcastAudienceRole; onClose: () => void }) {
  const [channel, setChannel] = useState<BroadcastChannel>('NOTIFICATION');
  const [mode, setMode] = useState<'NEW' | 'HISTORY'>('NEW');
  return (
    <SidePanelShell title="সবাইকে পাঠান" onClose={onClose}>
      {/* Which of the two: the bell, or the Support chat. The sidebar's own "which list" tabs (owner, 2026-12-10):
          full width, equal halves, the chosen one underlined with the brand gradient. */}
      <UnderlineTabs tabs={CHANNELS} activeId={channel} onSelect={setChannel} label="Channel" />
      <ChipRow chips={MODES} activeId={mode} onSelect={setMode} label="Broadcast" rowClassName="px-0 py-[12px]" />
      {mode === 'NEW' ? (
        <Composer key={channel} adminId={adminId} channel={channel} initialRole={initialRole} onSent={() => setMode('HISTORY')} />
      ) : (
        <History adminId={adminId} channel={channel} />
      )}
    </SidePanelShell>
  );
}

function SectionTitle({ children }: { children: React.ReactNode }) {
  return <p className="mt-[16px] text-[13px] font-semibold text-muted">{children}</p>;
}

function Composer({ adminId, channel, initialRole, onSent }: { adminId: string; channel: BroadcastChannel; initialRole: BroadcastAudienceRole; onSent: () => void }) {
  const isNotification = channel === 'NOTIFICATION';
  const queryClient = useQueryClient();
  const [title, setTitle] = useState('');
  const [role, setRole] = useState<BroadcastAudienceRole>(initialRole);
  const [verification, setVerification] = useState<BroadcastVerification>('ALL');
  const [pickMode, setPickMode] = useState<BroadcastPickMode>('ALL');
  const [topN, setTopN] = useState(5);
  const [included, setIncluded] = useState<string[]>([]);
  const [excluded, setExcluded] = useState<string[]>([]);
  const [search, setSearch] = useState('');
  const [showPeople, setShowPeople] = useState(false);
  const [message, setMessage] = useState('');
  const [viaApp, setViaApp] = useState(true);
  const [viaSms, setViaSms] = useState(false);
  const [when, setWhen] = useState<'NOW' | 'LATER'>('NOW');
  const [scheduledAt, setScheduledAt] = useState(() => toLocalInput(new Date(Date.now() + 60 * 60_000)));
  const [isConfirming, setIsConfirming] = useState(false);
  // "Now", refreshed every half minute: a time that has passed can no longer be scheduled.
  const [nowMs, setNowMs] = useState(() => Date.now());
  useEffect(() => {
    const timer = setInterval(() => setNowMs(Date.now()), 30_000);
    return () => clearInterval(timer);
  }, []);

  const audience: BroadcastAudience = useMemo(
    () => ({ audienceRole: role, verification, pickMode, topN: pickMode === 'TOP' ? topN : undefined, includeIds: pickMode === 'SELECTED' ? included : undefined, excludeIds: excluded }),
    [role, verification, pickMode, topN, included, excluded],
  );
  const debouncedAudience = useDebounced(audience);
  const debouncedSearch = useDebounced(search);

  // Another kind or verification: the old picks and exclusions belong to other people.
  const changeRole = (next: BroadcastAudienceRole) => {
    setRole(next);
    setIncluded([]);
    setExcluded([]);
  };
  const changeVerification = (next: BroadcastVerification) => {
    setVerification(next);
    setIncluded([]);
    setExcluded([]);
  };

  const preview = useQuery({
    queryKey: ['broadcast-preview', adminId, debouncedAudience],
    queryFn: () => broadcastService.preview(debouncedAudience),
    enabled: !(debouncedAudience.pickMode === 'SELECTED' && !debouncedAudience.includeIds?.length),
  });
  const people = useQuery({
    queryKey: ['broadcast-candidates', adminId, role, verification, debouncedSearch],
    queryFn: () => broadcastService.candidates(role, verification, debouncedSearch),
    enabled: showPeople || pickMode === 'SELECTED',
  });

  const isPicking = pickMode === 'SELECTED';
  const toggle = (id: string) => {
    if (isPicking) setIncluded((list) => (list.includes(id) ? list.filter((item) => item !== id) : [...list, id]));
    else setExcluded((list) => (list.includes(id) ? list.filter((item) => item !== id) : [...list, id]));
  };
  const isChecked = (id: string) => (isPicking ? included.includes(id) : !excluded.includes(id));

  const count = isPicking && included.length === 0 ? 0 : (preview.data?.count ?? 0);
  const scheduleDate = when === 'LATER' ? new Date(scheduledAt) : null;
  const isScheduleValid = when === 'NOW' || (scheduleDate !== null && !Number.isNaN(scheduleDate.getTime()) && scheduleDate.getTime() > nowMs);
  const canSend =
    message.trim().length > 0 && (!isNotification || title.trim().length > 0) && (viaApp || viaSms) && count > 0 && isScheduleValid && !preview.isFetching;

  const send = useMutation({
    mutationFn: () =>
      broadcastService.create({
        ...audience,
        channel,
        title: isNotification ? title.trim() : undefined,
        message: message.trim(),
        viaApp,
        // A notification lives in the app only; SMS belongs to the Support-chat message.
        viaSms: isNotification ? false : viaSms,
        scheduledAt: scheduleDate ? scheduleDate.toISOString() : undefined,
      }),
    onSuccess: (created) => {
      toast.success(when === 'NOW' ? `${created.recipientCount} জনের কাছে পাঠানো হচ্ছে।` : `${dateTime(created.scheduledAt)}-এ ${created.recipientCount} জনের কাছে যাবে।`);
      setIsConfirming(false);
      setTitle('');
      setMessage('');
      void queryClient.invalidateQueries({ queryKey: ['broadcasts', adminId] });
      onSent();
    },
    onError: (error) => toast.error(apiError(error, 'পাঠানো যায়নি।')),
  });

  return (
    <div className="pb-[24px]">
      <SectionTitle>কারা পাবে</SectionTitle>
      <ChipRow chips={ROLES} activeId={role} onSelect={changeRole} label="Who" rowClassName="px-0 py-[8px]" />
      <ChipRow chips={VERIFICATIONS} activeId={verification} onSelect={changeVerification} label="Verification" rowClassName="px-0 py-[4px]" />
      {verification !== 'ALL' && <p className="text-[12px] font-medium text-muted">প্রোভাইডার: KYC অনুমোদিত হলে ভেরিফাইড। কাস্টমার ও টেকনিশিয়ান: ফোন নম্বর ভেরিফাই করা থাকলে।</p>}

      <SectionTitle>কতজন</SectionTitle>
      <ChipRow chips={PICKS} activeId={pickMode} onSelect={setPickMode} label="How many" rowClassName="px-0 py-[8px]" />
      {pickMode === 'TOP' && (
        <div className="flex flex-wrap items-center gap-[8px]">
          {TOP_PRESETS.map((value) => (
            <button key={value} type="button" onClick={() => setTopN(value)} className={filterChipClass(topN === value)}>
              টপ {value}
            </button>
          ))}
          <label className="flex h-[36px] items-center gap-[6px] rounded-[20px] border border-chip px-[12px] text-[14px] font-semibold text-muted">
            অন্য
            <input type="number" min={1} max={10000} value={topN} onChange={(event) => setTopN(Math.max(1, Math.min(10000, Number(event.target.value) || 1)))} className="w-[64px] bg-transparent text-ink outline-none" />
          </label>
          <p className="w-full text-[12px] font-medium text-muted">যাদের সবচেয়ে বেশি অর্ডার সম্পন্ন হয়েছে, তারা আগে।</p>
        </div>
      )}

      {/* The people: tick to pick (বাছাই করে), or untick to leave someone out (otherwise). */}
      <div className="mt-[10px] rounded-[12px] border border-line bg-white">
        {!isPicking && (
          <button type="button" onClick={() => setShowPeople((value) => !value)} className="flex w-full cursor-pointer items-center justify-between px-[12px] py-[10px] text-[14px] font-semibold text-ink">
            <span>কাউকে বাদ দিতে চান?{excluded.length > 0 && <span className="text-[#d64545]"> ({excluded.length} জন বাদ)</span>}</span>
            <span className="text-[13px] text-primary">{showPeople ? 'লুকান' : 'লিস্ট দেখুন'}</span>
          </button>
        )}
        {(isPicking || showPeople) && (
          <div className={isPicking ? 'p-[12px]' : 'border-t border-line p-[12px]'}>
            {isPicking && <p className="pb-[8px] text-[13px] font-semibold text-ink">যাদের পাঠাবেন টিক দিন ({included.length} জন)</p>}
            <div className="flex items-center gap-[8px] rounded-[10px] border border-line px-[10px] py-[8px]">
              <HugeiconsIcon icon={Search01Icon} size={16} className="text-muted" />
              <input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="নাম বা নম্বর দিয়ে খুঁজুন" className={fieldControlClass} />
            </div>
            <ul className="mt-[8px] max-h-[280px] overflow-y-auto">
              {people.isLoading && <li className="p-[12px] text-center text-[13px] font-medium text-muted">লোড হচ্ছে...</li>}
              {people.data?.length === 0 && <li className="p-[12px] text-center text-[13px] font-medium text-muted">কাউকে পাওয়া যায়নি।</li>}
              {people.data?.slice(0, 200).map((person) => {
                const name = person.name || person.mobileNumber;
                return (
                  <li key={person.id}>
                    <label className="flex cursor-pointer items-center gap-[10px] rounded-[10px] px-[6px] py-[6px] hover:bg-surface">
                      <input type="checkbox" checked={isChecked(person.id)} onChange={() => toggle(person.id)} className="size-[18px] shrink-0 cursor-pointer accent-primary" />
                      <SupportAvatar name={name} photo={person.profilePhoto} sizeClass="size-[32px]" />
                      <span className="flex min-w-0 flex-1 flex-col">
                        <span className="truncate text-[14px] font-semibold text-ink">{name}</span>
                        <span className="truncate text-[12px] font-medium text-muted">
                          {ROLE_WORD[person.role]} · {person.isVerified ? 'ভেরিফাইড' : 'নন-ভেরিফাইড'} · {person.completedOrders} অর্ডার সম্পন্ন
                        </span>
                      </span>
                    </label>
                  </li>
                );
              })}
            </ul>
          </div>
        )}
      </div>

      {/* Who it reaches, live. */}
      <div className="mt-[12px] rounded-[12px] bg-surface p-[12px]">
        <p className="text-[15px] font-bold text-ink">{preview.isFetching ? 'গোনা হচ্ছে...' : `${count} জন পাবে`}</p>
        {preview.data && count > 0 && (
          <>
            {role === 'ALL' && (
              <p className="mt-[2px] text-[12px] font-medium text-muted">
                Customer {preview.data.byRole.CUSTOMER} · Provider {preview.data.byRole.PROVIDER} · Technician {preview.data.byRole.TECHNICIAN}
              </p>
            )}
            <p className="mt-[4px] text-[12px] font-medium leading-relaxed text-muted">
              {preview.data.sample.map((person) => person.name || person.mobileNumber).join(', ')}
              {preview.data.count > preview.data.sample.length && ` এবং আরও ${preview.data.count - preview.data.sample.length} জন`}
            </p>
          </>
        )}
        <p className="mt-[4px] text-[12px] font-medium text-muted">Banned অ্যাকাউন্ট কখনো পায় না।</p>
      </div>

      {isNotification && (
        <>
          <SectionTitle>নোটিফিকেশনের টাইটেল</SectionTitle>
          <input
            value={title}
            onChange={(event) => setTitle(event.target.value.slice(0, MAX_TITLE))}
            placeholder="যেমন: এই সপ্তাহে এসি সার্ভিসে ২০% ছাড়"
            className={`${fieldControlClass} mt-[8px] h-[40px] w-full rounded-[10px] border border-line px-[12px]`}
          />
          <p className="text-right text-[12px] font-medium text-muted">
            {title.length}/{MAX_TITLE}
          </p>
        </>
      )}

      <SectionTitle>{isNotification ? 'বিস্তারিত' : 'মেসেজ'}</SectionTitle>
      <textarea
        value={message}
        onChange={(event) => setMessage(event.target.value.slice(0, MAX_MESSAGE))}
        rows={5}
        placeholder={isNotification ? 'টাইটেলের নিচে যা দেখাবে' : 'যেমন: এই সপ্তাহে এসি সার্ভিসে ২০% ছাড়!'}
        className={`${fieldControlClass} mt-[8px] w-full resize-y rounded-[10px] border border-line px-[12px] py-[10px] leading-relaxed`}
      />
      <p className="text-right text-[12px] font-medium text-muted">
        {message.length}/{MAX_MESSAGE}
      </p>

      <SectionTitle>কিভাবে যাবে</SectionTitle>
      <label className="mt-[8px] flex cursor-pointer items-start gap-[10px] rounded-[10px] border border-line bg-white p-[12px]">
        <input type="checkbox" checked={viaApp} onChange={(event) => setViaApp(event.target.checked)} className="mt-[2px] size-[18px] shrink-0 cursor-pointer accent-primary" />
        <span>
          <span className="block text-[14px] font-semibold text-ink">{isNotification ? 'অ্যাপে (নোটিফিকেশনে)' : 'অ্যাপে (Support চ্যাটে)'}</span>
          <span className="block text-[12px] font-medium text-muted">
            {isNotification
              ? 'প্রত্যেকের ঘণ্টায় জমা থাকবে (আনরিড), অ্যাপ খোলা থাকলে সাথে সাথে পপআপ।'
              : 'প্রত্যেকের Support চ্যাটে মেসেজটা থাকবে, সাথে নোটিফিকেশন।'}
          </span>
        </span>
      </label>
      {!isNotification && (
      <label className="mt-[8px] flex cursor-pointer items-start gap-[10px] rounded-[10px] border border-line bg-white p-[12px]">
        <input type="checkbox" checked={viaSms} onChange={(event) => setViaSms(event.target.checked)} className="mt-[2px] size-[18px] shrink-0 cursor-pointer accent-primary" />
        <span>
          <span className="block text-[14px] font-semibold text-ink">মোবাইলে SMS</span>
          <span className="block text-[12px] font-medium text-[#b7791f]">SMS গেটওয়ে এখনো সেট করা হয়নি। এখন বেছে নিলে রেকর্ড থাকবে, SMS যাবে না।</span>
        </span>
      </label>
      )}

      <SectionTitle>কখন</SectionTitle>
      <ChipRow chips={WHEN} activeId={when} onSelect={setWhen} label="When" rowClassName="px-0 py-[8px]" />
      {when === 'LATER' && (
        <div className="rounded-[10px] border border-line bg-white px-[12px] py-[8px]">
          <input type="datetime-local" value={scheduledAt} min={toLocalInput(new Date(nowMs))} onChange={(event) => setScheduledAt(event.target.value)} className={`${fieldControlClass} w-full`} />
        </div>
      )}
      {when === 'LATER' && !isScheduleValid && <p className="mt-[4px] text-[12px] font-medium text-[#d64545]">সামনের কোনো সময় বেছে নিন।</p>}

      <div className="mt-[20px] rounded-[12px] border border-line bg-surface p-[12px]">
        {isConfirming ? (
          <>
            <p className="text-[13px] font-semibold text-ink">{when === 'NOW' ? `এখনই ${count} জনকে পাঠাবেন?` : `${scheduleDate ? dateTime(scheduleDate.toISOString()) : ''}-এ ${count} জনকে পাঠাবেন?`}</p>
            <p className="mt-[4px] text-[12px] font-medium text-muted">পাঠানো মেসেজ ফেরত আনা যায় না। শিডিউল করা মেসেজ পাঠানোর আগে বাতিল করা যায়।</p>
            <div className="mt-[10px] flex gap-[8px]">
              <button type="button" disabled={send.isPending} onClick={() => setIsConfirming(false)} className="h-[40px] flex-1 cursor-pointer rounded-[10px] border border-chip bg-white text-[14px] font-semibold text-ink disabled:opacity-50">
                না
              </button>
              <button type="button" disabled={send.isPending} onClick={() => send.mutate()} className="h-[40px] flex-1 cursor-pointer rounded-[10px] bg-primary text-[14px] font-semibold text-white hover:bg-primary/90 disabled:bg-primary-disabled">
                {send.isPending ? 'পাঠানো হচ্ছে...' : 'হ্যাঁ, পাঠান'}
              </button>
            </div>
          </>
        ) : (
          <button
            type="button"
            disabled={!canSend}
            onClick={() => setIsConfirming(true)}
            className="h-[40px] w-full cursor-pointer rounded-[10px] bg-primary text-[14px] font-semibold text-white hover:bg-primary/90 disabled:cursor-not-allowed disabled:bg-primary-disabled"
          >
            {when === 'NOW' ? 'পাঠান' : 'শিডিউল করুন'}
          </button>
        )}
      </div>
    </div>
  );
}

function History({ adminId, channel }: { adminId: string; channel: BroadcastChannel }) {
  const queryClient = useQueryClient();
  const queryKey = ['broadcasts', adminId];
  // While one is sending or waiting, keep the counts fresh.
  const { data: all = [], isLoading } = useQuery({
    queryKey,
    queryFn: broadcastService.list,
    refetchInterval: (query) => (query.state.data?.some((row) => row.status === 'SENDING' || row.status === 'SCHEDULED') ? 10_000 : false),
  });
  const cancel = useMutation({
    mutationFn: broadcastService.cancel,
    onSuccess: () => {
      toast.success('বাতিল করা হয়েছে।');
      void queryClient.invalidateQueries({ queryKey });
    },
    onError: (error) => toast.error(apiError(error, 'বাতিল করা যায়নি।')),
  });

  // Each tab shows its own: notifications sent, or Support-chat messages sent. Older rows are messages.
  const data = all.filter((row) => (row.channel ?? 'MESSAGE') === channel);

  if (isLoading) return <LoadingState />;
  if (data.length === 0)
    return <p className="text-[14px] font-medium text-muted">{channel === 'NOTIFICATION' ? 'এখনো কোনো নোটিফিকেশন পাঠানো হয়নি।' : 'এখনো কোনো মেসেজ পাঠানো হয়নি।'}</p>;
  return (
    <ul className="flex flex-col gap-[10px] pb-[24px]">
      {data.map((row) => {
        const status = STATUS[row.status];
        return (
          <li key={row.id} className="rounded-[12px] border border-line bg-white p-[12px]">
            <div className="flex items-center justify-between gap-[8px]">
              <span className="text-[12px] font-medium text-muted">
                {row.status === 'SENT' && row.sentAt ? dateTime(row.sentAt) : dateTime(row.scheduledAt)} · {ROLE_WORD[row.audienceRole]}
                {row.pickMode === 'TOP' && row.topN ? ` · টপ ${row.topN}` : ''}
                {row.pickMode === 'SELECTED' ? ' · বাছাই করা' : ''}
              </span>
              <span className={`shrink-0 text-[12px] font-semibold ${status.className}`}>{status.text}</span>
            </div>
            {row.title && <p className="mt-[6px] text-[14px] font-semibold text-ink">{row.title}</p>}
            <p className={`line-clamp-3 whitespace-pre-wrap text-[14px] font-medium ${row.title ? 'text-muted' : 'mt-[6px] text-ink'}`}>{row.message}</p>
            <p className="mt-[6px] text-[12px] font-medium text-muted">
              {row.recipientCount} জন
              {row.viaApp && ` · ${row.channel === 'NOTIFICATION' ? 'নোটিফিকেশন' : 'অ্যাপে'} ${row.appSent} জন পেয়েছেন`}
              {row.viaSms && (row.smsStatus === 'NO_GATEWAY' ? ' · SMS: গেটওয়ে সেট হয়নি' : ' · SMS')}
            </p>
            {row.status === 'FAILED' && row.error && <p className="mt-[4px] text-[12px] font-medium text-[#d64545]">{row.error}</p>}
            {row.status === 'SCHEDULED' && (
              <button type="button" disabled={cancel.isPending} onClick={() => cancel.mutate(row.id)} className="mt-[8px] h-[40px] w-full cursor-pointer rounded-[10px] border border-chip bg-white text-[14px] font-semibold text-ink disabled:opacity-50">
                বাতিল করুন
              </button>
            )}
          </li>
        );
      })}
    </ul>
  );
}
