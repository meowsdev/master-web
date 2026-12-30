'use client';

import { useState } from 'react';
import { translate, useLocalizedName, useT } from '@/lib/i18n';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { Alert02Icon, CalculatorIcon, Note01Icon, Time02Icon, Wallet01Icon, Wrench01Icon } from '@hugeicons/core-free-icons';
import { SidePanelShell } from '@/components/modals/SidePanelShell';
import { OrderField, OrderSelect, fieldControlClass } from '@/components/modals/place-order/OrderField';
import { PicturePicker } from '../PicturePicker';
import { AdminServiceInput, adminService } from '@/services/admin.service';
import { servicesService } from '@/services/services.service';
import { VariantsEditor } from './AdminCatalogPanel';
import { useAdminCatalog } from '../useAdminCatalog';
import { useOrderPanelStore } from '@/store/useOrderPanelStore';
import { hoursTextToMinutes, minutesToHoursText, sanitizeHoursInput } from '@/lib/duration';
import { PriceUnit, Service } from '@/types/service.types';
import { apiErrorMessage } from '@/lib/api-error';

/*
 * How this package's price is counted. It is the package's own setting and every option of it follows: saving writes
 * it down to each option, which is what the card, the cart and the work clock read (owner, 2026-12-30). Sizes like
 * "1 - 3 Ton" are not units: they are separate options, each with its own price.
 */
const PRICE_UNIT_OPTIONS: Array<{ value: PriceUnit; label: string }> = [
  { value: 'FIXED', label: 'Fixed price (one job, one price)' },
  { value: 'PER_UNIT', label: 'Per unit (price x how many)' },
  { value: 'PER_SQFT', label: 'Per sq ft (price x area)' },
];


function Toggle({ label, isOn, onChange }: { label: string; isOn: boolean; onChange: (isOn: boolean) => void }) {
  const t = useT();
  return (
    <label className="flex cursor-pointer items-center gap-[8px] text-[14px] font-semibold text-ink">
      <input type="checkbox" checked={isOn} onChange={(event) => onChange(event.target.checked)} className="size-[18px] accent-primary" />
      {t(label)}
    </label>
  );
}

interface AdminServicePanelProps {
  /** The service being edited, or null to create a new one. */
  service: Service | null;
  /** A new service starts under this main service (set right after one is created). */
  defaultCategoryId?: string;
  onClose: () => void;
}

/*
 * Create or edit one service, in the right-hand panel. Every rule (who may do it, valid price, valid image link) is checked by the
 * backend; the form only collects the fields. Mount it with a key so switching service starts a fresh form.
 */
export function AdminServicePanel({ service, defaultCategoryId, onClose }: AdminServicePanelProps) {
  const t = useT();
  const l = useLocalizedName();
  const queryClient = useQueryClient();
  const openPanel = useOrderPanelStore((state) => state.open);
  const { data: categories = [] } = useQuery({ queryKey: ['admin-categories'], queryFn: servicesService.getCategories });

  const [categoryId, setCategoryId] = useState(service?.categoryId ?? defaultCategoryId ?? '');
  const [name, setName] = useState(service?.name ?? '');
  const [nameBn, setNameBn] = useState(service?.nameBn ?? '');
  const [description, setDescription] = useState(service?.description ?? '');
  const [basePrice, setBasePrice] = useState(service ? String(Number(service.basePrice)) : '');
  // Typed in hours (1.5 = 90 minutes); saved in minutes as before.
  const [durationHours, setDurationHours] = useState(minutesToHoursText(service?.durationMin));
  const [imageUrl, setImageUrl] = useState(service?.imageUrl ?? '');
  const [featuresText, setFeaturesText] = useState((service?.features ?? []).join('\n'));
  const [priceUnit, setPriceUnit] = useState<PriceUnit>(service?.priceUnit ?? 'FIXED');
  const [isPopular, setIsPopular] = useState(service?.isPopular ?? false);
  const [isFeatured, setIsFeatured] = useState(service?.isFeatured ?? false);

  const price = Number(basePrice);
  const isReady = Boolean(categoryId && name.trim() && description.trim() && basePrice !== '' && price >= 0);

  const save = useMutation({
    mutationFn: async () => {
      const input: AdminServiceInput = {
        categoryId,
        name: name.trim(),
        nameBn: nameBn.trim() || null,
        description: description.trim(),
        basePrice: price,
        durationMin: hoursTextToMinutes(durationHours) ?? undefined,
        // An empty picture is left out when there was none, and cleared (null) when it was removed.
        imageUrl: imageUrl.trim() || (service?.imageUrl ? null : undefined),
        features: featuresText.split('\n').map((line) => line.trim()).filter(Boolean),
        // The same answer as the dropdown: the old checkbox asked it twice and nothing read it.
        isFixedPrice: priceUnit === 'FIXED',
        priceUnit,
        isPopular,
        isFeatured,
      };
      return service ? adminService.updateService(service.id, input).then(() => service.id) : adminService.createService(input).then((created) => created.id);
    },
    onSuccess: (savedId) => {
      toast.success(service ? t('Service saved') : t('Service created'));
      queryClient.invalidateQueries({ queryKey: ['admin-services'] });
      queryClient.invalidateQueries({ queryKey: ['order-catalog'] });
      queryClient.invalidateQueries({ queryKey: ['admin-catalog-tree'] });
      queryClient.invalidateQueries({ queryKey: ['admin-catalog-ungrouped'] });
      // After creating, the panel stays open on the new service so it can be refined.
      openPanel(savedId, 'adminService');
    },
    onError: (error) => toast.error(apiErrorMessage(error, translate('The service could not be saved'))),
  });

  return (
    <SidePanelShell title={service ? service.name : t('New service')} onClose={onClose}>
      <form
        onSubmit={(event) => {
          event.preventDefault();
          save.mutate();
        }}
        className="pb-[24px]"
      >
          <OrderSelect icon={Wrench01Icon} placeholder={t('Main service (category)')} value={categoryId || null} options={categories.map((category) => ({ value: category.id, label: l(category.name, category.nameBn) }))} onChange={setCategoryId} />

          <OrderField icon={Note01Icon}>
            <input value={name} onChange={(event) => setName(event.target.value)} maxLength={100} placeholder={t('Service name')} className={fieldControlClass} />
          </OrderField>
          <OrderField icon={Note01Icon}>
            <input value={nameBn} onChange={(event) => setNameBn(event.target.value)} maxLength={150} placeholder={t('Bengali name (optional)')} className={fieldControlClass} />
          </OrderField>
          <OrderField icon={Alert02Icon}>
            <input value={description} onChange={(event) => setDescription(event.target.value)} maxLength={255} placeholder={t('Short description')} className={fieldControlClass} />
          </OrderField>

          <div className="flex gap-[16px]">
            <div className="min-w-0 flex-1">
              <OrderField icon={Wallet01Icon}>
                <input inputMode="numeric" value={basePrice} onChange={(event) => setBasePrice(event.target.value.replace(/\D/g, '').slice(0, 7))} placeholder={t('Base price (৳)')} className={fieldControlClass} />
              </OrderField>
            </div>
            <div className="min-w-0 flex-1">
              <OrderField icon={Time02Icon}>
                <input inputMode="decimal" value={durationHours} onChange={(event) => setDurationHours(sanitizeHoursInput(event.target.value))} placeholder={t('Work time (hours)')} className={fieldControlClass} />
              </OrderField>
            </div>
          </div>

          <OrderSelect icon={CalculatorIcon} placeholder={t('How is the price counted?')} value={priceUnit} options={PRICE_UNIT_OPTIONS} onChange={(value) => value && setPriceUnit(value as PriceUnit)} />
          <p className="-mt-[6px] mb-[10px] text-[13px] leading-relaxed text-muted">{t('Every option of this package follows this, and the work time too.')}</p>

          <PicturePicker value={imageUrl} onChange={setImageUrl} />
          <OrderField icon={Note01Icon}>
            <textarea value={featuresText} onChange={(event) => setFeaturesText(event.target.value)} rows={3} placeholder={t('Features, one per line')} className={`${fieldControlClass} resize-none`} />
          </OrderField>

          <div className="mt-[20px] flex flex-wrap gap-x-[24px] gap-y-[10px]">
            <Toggle label={t('Popular')} isOn={isPopular} onChange={setIsPopular} />
            <Toggle label={t('Featured')} isOn={isFeatured} onChange={setIsFeatured} />
          </div>

          <div className="mt-[28px] flex justify-center">
            <button type="submit" disabled={!isReady || save.isPending} className="cursor-pointer rounded-[8px] bg-primary px-[20px] py-[8px] text-[14px] font-semibold text-white transition-colors hover:bg-primary/90 disabled:cursor-not-allowed disabled:bg-primary-disabled">
              {save.isPending ? 'Saving...' : service ? t('Save changes') : t('Create service')}
            </button>
          </div>
      </form>
      {service && <ServiceContentSection serviceId={service.id} />}
    </SidePanelShell>
  );
}

/* The priced options of this sub-service. Overview, FAQ, How to order, Review and Details belong to its main service. */
function ServiceContentSection({ serviceId }: { serviceId: string }) {
  const t = useT();
  const { mains } = useAdminCatalog();
  const main = mains.find((item) => item.services.some((sub) => sub.id === serviceId));
  const sub = main?.services.find((item) => item.id === serviceId);
  if (!main || !sub) return null;

  return (
    <div className="flex flex-col gap-[16px] pb-[24px]">
      <section className="flex flex-col gap-[10px] rounded-[16px] bg-surface p-[14px]">
        <div>
          <p className="text-[15px] font-semibold text-ink">{t('Options and prices')}</p>
          <p className="text-[12px] text-muted">{t('Clients choose from these and add them to the cart.')}</p>
        </div>
        <VariantsEditor sub={sub} />
      </section>
    </div>
  );
}
