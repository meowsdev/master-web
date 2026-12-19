'use client';
import { PhoneCopyButton } from '@/components/ui/CopyButton';

import { useState } from 'react';
import { isValidPhoneNumber } from 'react-phone-number-input/mobile';
import { Briefcase01Icon, UserIcon } from '@hugeicons/core-free-icons';
import { SidePanelShell } from '@/components/modals/SidePanelShell';
import { PhoneNumberField } from '@/components/modals/auth/PhoneNumberField';
import { OrderField, OrderSelect, fieldControlClass } from '@/components/modals/place-order/OrderField';
import { ASSIGNABLE_ROLES, GRANTABLE_STAFF_ROLES, STAFF_ROLE_LABEL, useStaffAccounts } from '@/hooks/useStaffAccounts';
import { AssignableRole, StaffRole } from '@/services/admin-staff.service';
import { useOrderCounselors, useSetCounselorPaused } from '@/hooks/useOrderCounselors';
import { useAuthStore } from '@/store/useAuthStore';
import { CounselorReportView } from '../counselor-report/CounselorReportView';
import { useT } from '@/lib/i18n';

const ROLE_OPTIONS = GRANTABLE_STAFF_ROLES.map((role) => ({ value: role, label: STAFF_ROLE_LABEL[role] }));
/** Changing an existing account's position also offers Admin. */
const CHANGE_ROLE_OPTIONS = ASSIGNABLE_ROLES.map((role) => ({ value: role, label: STAFF_ROLE_LABEL[role] }));

const ROLE_NOTE: Record<AssignableRole, string> = {
  ADMIN: 'Can manage everything in the app, including changing the role of other staff and admins.',
  MANAGER: 'Can manage every order, service, partner and client. Cannot ban anyone or manage specialists.',
  SUPPORT: 'Sees every order and chats with partners, specialists and clients.',
  HR: 'Sees every order and its chat.',
  COUNSELOR: 'Sees every order and its chat; the rest is whatever you turn on in "Counselor permissions" on the Staff tab.',
};

const primaryButton = 'cursor-pointer rounded-[8px] bg-primary px-[20px] py-[8px] text-[14px] font-semibold text-white transition-colors hover:bg-primary/90 disabled:cursor-not-allowed disabled:bg-primary-disabled';

/* Admin adds an office staff member: number, name, position. They then sign in with OTP on that number. */
export function AddStaffPanel({ adminId, onClose }: { adminId: string; onClose: () => void }) {
  const t = useT();
  const { create } = useStaffAccounts(adminId);
  const [phone, setPhone] = useState('');
  const [name, setName] = useState('');
  const [role, setRole] = useState<StaffRole | ''>('');
  const isReady = phone !== '' && isValidPhoneNumber(phone) && name.trim().length >= 2 && role !== '' && !create.isPending;

  return (
    <SidePanelShell title={t('Add a new staff member')} onClose={onClose}>
      <p className="mb-[8px] text-[13px] font-medium leading-relaxed text-muted">
        They log in with an OTP on this number and get the screens their role allows. A client&apos;s or partner&apos;s number cannot become staff.
      </p>
      <PhoneNumberField value={phone} onChange={setPhone} />
      <OrderField icon={UserIcon}>
        <input value={name} onChange={(event) => setName(event.target.value)} maxLength={100} placeholder={t('Name')} className={fieldControlClass} />
      </OrderField>
      <OrderSelect icon={Briefcase01Icon} placeholder={t('Choose a role')} value={role || null} options={ROLE_OPTIONS} onChange={(value) => setRole(value as StaffRole | '')} />
      {role && <p className="mt-[8px] text-[12px] font-medium text-muted">{ROLE_NOTE[role]}</p>}

      <div className="mt-[28px] flex justify-center">
        <button type="button" disabled={!isReady} onClick={() => role && create.mutate({ mobileNumber: phone, name: name.trim(), role }, { onSuccess: onClose })} className={primaryButton}>
          {create.isPending ? t('Adding...') : t('Add the staff member')}
        </button>
      </div>
    </SidePanelShell>
  );
}

/* One office account: details, change of position (Admin too), turn it off / on. Only the admin's own account is read only. */
export function StaffDetailsPanel({ adminId, staffId, onClose }: { adminId: string; staffId: string; onClose: () => void }) {
  const t = useT();
  const { staff, update } = useStaffAccounts(adminId);
  const person = staff.find((item) => item.id === staffId);
  const [role, setRole] = useState<AssignableRole | null>(null);
  const [isReportOpen, setIsReportOpen] = useState(false);
  const isViewerAdmin = useAuthStore((state) => state.user?.role === 'ADMIN');
  if (!person) return null;

  const isSelf = person.id === adminId;
  const isOff = person.status !== 'ACTIVE';
  const chosenRole = role ?? person.role;
  const canEdit = !isSelf && person.status !== 'BANNED';
  // A counselor's Income and expenses (owner, 2026-12-08): admins only, as the report's route is.
  const canSeeReport = isViewerAdmin && person.role === 'COUNSELOR';

  return (
    <SidePanelShell title={person.name || person.mobileNumber} onClose={onClose}>
      <dl className="flex flex-col gap-[10px] text-[14px] font-medium text-ink">
        <div className="flex justify-between gap-[12px]"><dt className="text-muted">{t('Phone')}</dt><dd className="inline-flex items-center gap-[2px]">{person.mobileNumber}<PhoneCopyButton number={person.mobileNumber} /></dd></div>
        <div className="flex justify-between gap-[12px]"><dt className="text-muted">{t('Role')}</dt><dd>{STAFF_ROLE_LABEL[person.role] ?? person.role}</dd></div>
        <div className="flex justify-between gap-[12px]"><dt className="text-muted">{t('Status')}</dt><dd className={isOff ? 'text-[#d64545]' : 'text-primary'}>{isOff ? 'Closed' : 'Active'}</dd></div>
        <div className="flex justify-between gap-[12px]"><dt className="text-muted">{t('Login')}</dt><dd>{person.isVerified ? t('Done') : t('Not yet')}</dd></div>
        <div className="flex justify-between gap-[12px]"><dt className="text-muted">{t('Added')}</dt><dd>{new Date(person.createdAt).toLocaleDateString('en-GB')}</dd></div>
      </dl>

      {!canEdit && (
        <p className="mt-[20px] text-[13px] font-medium text-muted">{isSelf ? t('Your own account cannot be changed here.') : t('A banned account cannot be changed here.')}</p>
      )}

      {canEdit && (
        <>
          <p className="mb-[4px] mt-[24px] text-[14px] font-semibold text-ink">{t('Change the role')}</p>
          <OrderSelect icon={Briefcase01Icon} placeholder={t('Role')} value={chosenRole} options={CHANGE_ROLE_OPTIONS} onChange={(value) => value && setRole(value as AssignableRole)} />
          <p className="mt-[8px] text-[12px] font-medium text-muted">{t(ROLE_NOTE[chosenRole])} {t('After a role change they have to log in again.')}</p>
          <div className="mt-[16px] flex justify-center">
            <button type="button" disabled={chosenRole === person.role || update.isPending} onClick={() => update.mutate({ staffId, change: { role: chosenRole } }, { onSuccess: () => setRole(null) })} className={primaryButton}>
              {t('Save the role')}
            </button>
          </div>

          {person.role === 'COUNSELOR' && <CounselorOrdersSwitch adminId={adminId} counselorId={person.id} />}

          <div className="mt-[28px] border-t border-line pt-[16px]">
            <p className="text-[14px] font-semibold text-ink">{isOff ? t('Reopen the account') : t('Close the account')}</p>
            <p className="mt-[4px] text-[12px] font-medium text-muted">{isOff ? t('They can log in again.') : t('They are logged out at once and cannot log in until the account is reopened.')}
              {!isOff && person.role === 'COUNSELOR' ? ` ${t('Their running orders are shared out evenly among the other counselors within a minute.')}` : ''}</p>
            <button
              type="button"
              disabled={update.isPending}
              onClick={() => update.mutate({ staffId, change: { status: isOff ? 'ACTIVE' : 'SUSPENDED' } })}
              className={`mt-[10px] h-[36px] cursor-pointer rounded-[8px] px-[16px] text-[14px] font-semibold text-white disabled:opacity-50 ${isOff ? 'bg-primary hover:bg-primary/90' : 'bg-[#d64545] hover:bg-[#bd3b3b]'}`}
            >
              {isOff ? t('Reopen') : t('Close')}
            </button>
          </div>
        </>
      )}

      {canSeeReport && (
        <div className="mt-[28px] border-t border-line pt-[16px]">
          <button type="button" onClick={() => setIsReportOpen((open) => !open)} aria-expanded={isReportOpen} className="h-[40px] w-full cursor-pointer rounded-[10px] border border-chip bg-white px-[16px] text-[14px] font-semibold text-ink">
            {isReportOpen ? t('Close the income and expenses') : t('See the income and expenses')}
          </button>
          {isReportOpen && (
            <div className="mt-[16px]">
              <CounselorReportView viewerId={adminId} counselorId={person.id} />
            </div>
          )}
        </div>
      )}
    </SidePanelShell>
  );
}

/*
 * A counselor's orders: how many are running, and the admin's "Gets no new orders" switch (leave, training...).
 * Paused: they keep their orders and get no new ones. Turning the account off instead shares their orders out.
 */
function CounselorOrdersSwitch({ adminId, counselorId }: { adminId: string; counselorId: string }) {
  const t = useT();
  const { data: counselors = [] } = useOrderCounselors(adminId);
  const setPaused = useSetCounselorPaused(adminId);
  const counselor = counselors.find((c) => c.id === counselorId);
  if (!counselor) return null;
  const isReceiving = !counselor.isPaused;

  return (
    <div className="mt-[28px] border-t border-line pt-[16px]">
      <div className="flex items-center gap-[12px]">
        <span className="flex min-w-0 flex-1 flex-col">
          <span className="text-[14px] font-semibold text-ink">{t('Gets new orders')}</span>
          <span className="text-[12px] font-medium text-muted">
            Running orders: {counselor.runningOrders}. Turned off, they keep their orders and only stop getting new ones.
          </span>
        </span>
        <button
          type="button"
          role="switch"
          aria-checked={isReceiving}
          aria-label={t('Gets new orders')}
          disabled={setPaused.isPending}
          onClick={() => setPaused.mutate({ counselorId, isPaused: isReceiving })}
          className={`relative h-[22px] w-[40px] shrink-0 cursor-pointer rounded-full transition-colors ${isReceiving ? 'bg-primary' : 'bg-muted/40'}`}
        >
          <span className={`absolute top-[3px] size-[16px] rounded-full bg-white shadow transition-all ${isReceiving ? 'left-[21px]' : 'left-[3px]'}`} />
        </button>
      </div>
    </div>
  );
}
