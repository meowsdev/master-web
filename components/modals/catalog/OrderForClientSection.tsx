'use client';

import { useRef, useState } from 'react';
import { useT } from '@/lib/i18n';
import { isValidPhoneNumber } from 'react-phone-number-input/mobile';
import { UserIcon } from '@hugeicons/core-free-icons';
import { PhoneNumberField } from '@/components/modals/auth/PhoneNumberField';
import { FormPart } from '@/components/modals/place-order/FormPart';
import { OrderField, fieldControlClass } from '@/components/modals/place-order/OrderField';
import type { ScheduleFormState } from '@/components/modals/place-order/ScheduleSection';
import { ClientLookupNote } from '@/components/super-app/admin/panels/AdminCreateOrderPanel';
import { ClientLookup, orderPlacementService } from '@/services/order-placement.service';

export interface OrderClient {
  phone: string;
  name: string;
  lookup: ClientLookup | null;
}

/** Ready to order for: a valid number that is not a partner / staff / blocked client, and a name (unless optional). */
export function clientMissing(client: OrderClient, { isNameOptional = false }: { isNameOptional?: boolean } = {}): string[] {
  const { lookup } = client;
  const cannotOrderFor = lookup?.found === true && (lookup.role !== 'CLIENT' || lookup.status !== 'ACTIVE');
  return [
    !(client.phone && isValidPhoneNumber(client.phone)) || cannotOrderFor ? "The client's number" : null,
    !isNameOptional && !client.name.trim() ? "The client's name" : null,
  ].filter((field): field is string => field !== null);
}

/*
 * Staff only, first part of the order confirmation: whom the order is for. A complete number is looked up at once;
 * a known client's name and last place fill in (anything staff typed themselves is kept).
 */
export function OrderForClientSection({ client, onChange, place, isNameOptional = false }: { client: OrderClient; onChange: (next: OrderClient) => void; place: ScheduleFormState; isNameOptional?: boolean }) {
  const latestPhone = useRef('');
  const filled = useRef({ name: '', address: '' });
  const [isLooking, setIsLooking] = useState(false);

  const changePhone = (phone: string) => {
    latestPhone.current = phone;
    onChange({ ...client, phone, lookup: null });
    if (!phone || !isValidPhoneNumber(phone)) return;
    setIsLooking(true);
    orderPlacementService
      .lookupClient(phone)
      .then((lookup) => {
        if (latestPhone.current !== phone) return; // the number changed while this was loading
        const isClient = lookup.found && lookup.role === 'CLIENT';
        const name = isClient ? (lookup.name ?? '') : '';
        onChange({
          phone,
          lookup,
          name: client.name.trim() === '' || client.name === filled.current.name ? name : client.name,
        });
        filled.current.name = name;

        const address = isClient ? (lookup.addressDetail ?? '') : '';
        if (place.addressDetail.trim() === '' || place.addressDetail === filled.current.address) place.setAddressDetail(address);
        filled.current.address = address;
        if (isClient && lookup.districtId && lookup.upazilaId) {
          place.selectDistrict(lookup.districtId);
          place.setUpazilaId(lookup.upazilaId);
        }
      })
      .catch(() => undefined) // only a convenience: everything can still be typed by hand
      .finally(() => setIsLooking(false));
  };

  const t = useT();
  const isDone = clientMissing(client, { isNameOptional }).length === 0;
  return (
    <FormPart step={0} title={t('Who the order is for')} hint={t("The client's number and name")} isDone={isDone}>
      <div className="mt-[14px]">
        <p className="text-[15px] font-semibold text-ink">{t('Who are you ordering for?')}</p>
        <p className="mb-[4px] text-[12px] text-muted">{t(isNameOptional ? 'Give the client’s number; the name is optional.' : 'Give the client’s number and name.')} {t('A new number creates a new client account.')}</p>
        <PhoneNumberField value={client.phone} onChange={changePhone} />
        {isLooking && <p className="mt-[8px] text-[12px] font-medium text-muted">{t('Searching...')}</p>}
        {client.lookup && <ClientLookupNote lookup={client.lookup} />}
        <OrderField icon={UserIcon}>
          <input
            value={client.name}
            onChange={(event) => onChange({ ...client, name: event.target.value })}
            maxLength={100}
            placeholder={isNameOptional ? t('Client’s name (optional)') : t('Client’s name')}
            className={fieldControlClass}
          />
        </OrderField>
      </div>
    </FormPart>
  );
}
