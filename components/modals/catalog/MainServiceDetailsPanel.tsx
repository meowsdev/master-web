'use client';

import { ReactNode, useState } from 'react';
import { useLocalizedName, useT } from '@/lib/i18n';
import { useQuery } from '@tanstack/react-query';
import { HugeiconsIcon } from '@hugeicons/react';
import { Cancel01Icon, CheckmarkCircle02Icon, PencilEdit01Icon, StarIcon } from '@hugeicons/core-free-icons';
import { SidePanelShell } from '@/components/modals/SidePanelShell';
import { PublishToggle } from '@/components/super-app/admin/panels/PublishToggle';
import { MainServiceIdentityEditor } from '@/components/super-app/admin/panels/MainServiceIdentityEditor';
import { DetailsTab, FaqTab, HowToOrderTab, OverviewTab, useAction } from '@/components/super-app/admin/panels/ServiceContentEditor';
import { useAdminCatalog } from '@/components/super-app/admin/useAdminCatalog';
import { useStaffPermissions } from '@/hooks/useStaffPermissions';
import { catalogService } from '@/services/catalog.service';
import { catalogAdminService } from '@/services/catalog-admin.service';
import { CatalogMainServiceDetail } from '@/types/catalog.types';
import { ScheduleCta } from './ScheduleCta';
import { ServiceReviews } from './ServiceReviews';
import { ChipRow } from '@/components/super-app/ChipRow';
import { Skeleton } from '@/components/ui/Skeleton';

const SECTIONS = [
  { id: 'overview', label: 'Overview' },
  { id: 'faq', label: 'FAQ' },
  { id: 'how-to-order', label: 'How to Order' },
  { id: 'review', label: 'Review' },
  { id: 'details', label: 'Details' },
] as const;
type SectionId = (typeof SECTIONS)[number]['id'];
type EditableId = Exclude<SectionId, 'review'>;

/*
 * Right-hand panel of a main service, opened with its chat: Overview, FAQ, How to Order, Review and Details.
 * Everyone sees the same panel; staff with service rights get a pencil on each part to change it in place.
 */
export function MainServiceDetailsPanel({ mainServiceId, onClose }: { mainServiceId: string; onClose: () => void }) {
  const t = useT();
  const l = useLocalizedName();
  const { data, isLoading, isError, refetch } = useMainServiceView(mainServiceId);

  return (
    <SidePanelShell title={data ? l(data.name, data.nameBn) : <Skeleton className="h-[18px] w-[150px] rounded-[4px]" />} onClose={onClose} footer={<ScheduleCta mainServiceId={mainServiceId} />}>
      {isLoading ? (
        <div className="animate-pulse space-y-[16px]">
          <div className="h-[24px] w-2/3 rounded bg-surface" />
          <div className="h-[160px] rounded-[12px] bg-surface" />
          <div className="h-[160px] rounded-[12px] bg-surface" />
        </div>
      ) : isError || !data ? (
        <div className="py-[40px] text-center">
          <p className="text-[14px] text-muted">{t('The information did not load.')}</p>
          <button type="button" onClick={() => refetch()} className="mt-[8px] cursor-pointer font-semibold text-primary underline">{t('Try again')}</button>
        </div>
      ) : (
        <MainServiceInfo key={data.id} data={data} />
      )}
    </SidePanelShell>
  );
}

/** A main service as the panels show it: the client read, or for staff the full catalog when it is unpublished. */
export function useMainServiceView(mainServiceId: string) {
  const { canManageServices: canEdit } = useStaffPermissions();
  const clientRead = useQuery({
    queryKey: ['catalog-main-service', mainServiceId],
    queryFn: () => catalogService.getMainService(mainServiceId),
    staleTime: 30_000,
    retry: canEdit ? false : 3,
  });
  // An unpublished main service is not in the client read; staff still see it, built from the full catalog.
  const { mains } = useAdminCatalog({ enabled: canEdit });
  const stored = mains.find((main) => main.id === mainServiceId);
  const data: CatalogMainServiceDetail | undefined =
    clientRead.data ??
    (canEdit && stored
      ? {
          id: stored.id,
          name: stored.name,
          nameBn: stored.nameBn,
          slug: stored.id,
          description: stored.description,
          iconUrl: stored.iconUrl,
          groupId: stored.groupId,
          group: stored.group,
          services: [],
          included: stored.included,
          excluded: stored.excluded,
          howToOrder: stored.howToOrder,
          details: stored.details,
          faqs: stored.faqs,
        }
      : undefined);
  const isLoading = (clientRead.isLoading || (canEdit && !stored && clientRead.isError)) && !data;
  return { data, isLoading, isError: !isLoading && !data, refetch: clientRead.refetch };
}

/*
 * Overview, FAQ, How to Order, Review and Details of a main service. On its own panel it opens with the service's
 * name, rating and (for staff) publish and category; inside a package's panel (embedded) it follows that package.
 */
export function MainServiceInfo({ data, embedded = false }: { data: CatalogMainServiceDetail; embedded?: boolean }) {
  const [activeSection, setActiveSection] = useState<SectionId>('overview');
  const [editing, setEditing] = useState<EditableId | null>(null);
  // Staff: the name / description / picture editor, opened by the pencil beside the name.
  const [isEditingIdentity, setIsEditingIdentity] = useState(false);
  const { canManageServices: canEdit } = useStaffPermissions();
  // Staff edit the stored values (the public read fills an empty How to order with the standard steps).
  const { mains } = useAdminCatalog({ enabled: canEdit });
  const t = useT();
  const l = useLocalizedName();
  const displayName = l(data.name, data.nameBn);
  const stored = mains.find((main) => main.id === data.id);
  const publish = useAction((isActive: boolean) => catalogAdminService.updateMainService(data.id, { isActive }), 'Saved');

  const jumpTo = (id: SectionId) => {
    setActiveSection(id);
    document.getElementById(`main-service-section-${id}`)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };
  const editButton = (id: EditableId) =>
    canEdit && stored ? (
      <button
        type="button"
        onClick={() => setEditing((current) => (current === id ? null : id))}
        className="flex cursor-pointer items-center gap-[4px] rounded-full px-[10px] py-[4px] text-[13px] font-semibold text-primary transition-colors hover:bg-secondary"
      >
        {editing === id ? (
          t('Done')
        ) : (
          <>
            <HugeiconsIcon icon={PencilEdit01Icon} size={16} strokeWidth={1.8} /> {t('Edit')}
          </>
        )}
      </button>
    ) : null;

  return (
    <div className="flex flex-col gap-[20px] pb-[16px]">
      <div>
        {/* Who the service is: its category, picture, name and how clients rate it, with room to breathe. */}
        <div className={`rounded-[16px] border border-line bg-white ${embedded ? 'p-[14px]' : 'p-[16px]'}`}>
          {data.group && (
            <span className="inline-flex items-center rounded-full bg-secondary/60 px-[10px] py-[3px] text-[11px] font-semibold uppercase tracking-[0.6px] text-ink">
              {embedded ? t('About the service') : l(data.group.name, data.group.nameBn)}
            </span>
          )}
          <div className={`flex items-center gap-[12px] ${data.group ? 'mt-[12px]' : ''}`}>
            {!embedded && <ServicePicture source={data.iconUrl ?? null} />}
            <h2 className={`min-w-0 flex-1 font-semibold leading-[1.25] text-ink ${embedded ? 'text-[18px] tracking-[-0.36px]' : 'text-[22px] tracking-[-0.44px]'}`}>{displayName}</h2>
            {/* Staff: publish / unpublish and the pencil that opens the editor, right beside the name. */}
            {canEdit && stored && !embedded && (
              <div className="flex shrink-0 items-center gap-[6px]">
                <PublishToggle isPublished={stored.isActive} onChange={(isActive) => publish.mutate(isActive)} />
                <button
                  type="button"
                  onClick={() => setIsEditingIdentity((isOpen) => !isOpen)}
                  aria-label={t('Edit name, description and icon')}
                  aria-expanded={isEditingIdentity}
                  title={t('Edit name, description and icon')}
                  className={`flex size-[32px] cursor-pointer items-center justify-center rounded-full transition-colors ${isEditingIdentity ? 'bg-secondary text-ink' : 'text-primary hover:bg-secondary'}`}
                >
                  <HugeiconsIcon icon={PencilEdit01Icon} size={18} strokeWidth={1.8} />
                </button>
              </div>
            )}
          </div>
          <div className="mt-[12px] flex flex-wrap items-center gap-[8px] text-[13px]">
            <span className="inline-flex items-center gap-[4px] rounded-full bg-surface px-[10px] py-[4px] font-bold text-ink">
              <HugeiconsIcon icon={StarIcon} size={15} className="fill-[#f5a524] text-[#f5a524]" />
              {data.rating?.average != null ? data.rating.average.toFixed(2) : t('New')}
            </span>
            {(data.servedCount ?? 0) > 0 && (
              <span className="inline-flex items-center rounded-full bg-surface px-[10px] py-[4px] font-semibold text-ink">{data.servedCount}+ {t('served')}</span>
            )}
            <span className="inline-flex items-center rounded-full bg-surface px-[10px] py-[4px] font-medium text-muted">
              {data.rating?.count ?? 0} {t('reviews')}{data.services.length ? ` · ${data.services.length} ${t('services')}` : ''}
            </span>
          </div>
        </div>

        {canEdit && stored && !embedded && isEditingIdentity && (
          <div className="mt-[12px]">
            <MainServiceIdentityEditor main={stored} onClose={() => setIsEditingIdentity(false)} />
          </div>
        )}
      </div>

      {/* Same chips as the sidebar filters; stays on top while the sections scroll by. */}
      <div className="sticky top-[-20px] z-10 -mx-[20px] bg-white">
        <ChipRow label={t('service information')} chips={SECTIONS} activeId={activeSection} onSelect={jumpTo} rowClassName="px-[20px] py-[10px]" />
      </div>

      <Section id="overview" title={`${t('Overview of')} ${displayName}`} action={editButton('overview')}>
        {editing === 'overview' && stored ? (
          <OverviewTab kind="main" id={data.id} included={stored.included} excluded={stored.excluded} />
        ) : (
          <>
            <Checklist title={t("What's included?")} items={data.included} isIncluded />
            <Checklist title={t("What's excluded?")} items={data.excluded} isIncluded={false} />
            {data.included.length === 0 && data.excluded.length === 0 && <Empty text="No information has been added yet." />}
          </>
        )}
      </Section>

      <Section id="faq" title="FAQ" action={editButton('faq')}>
        {editing === 'faq' && stored ? (
          <FaqTab kind="main" faqs={stored.faqs} owner={{ categoryId: data.id }} />
        ) : data.faqs.length === 0 ? (
          <Empty text="No question has been added yet." />
        ) : (
          <div className="divide-y divide-line rounded-[12px] border border-line">
            {data.faqs.map((faq) => (
              <details key={faq.id} className="group px-[14px] py-[12px]">
                <summary className="flex cursor-pointer list-none items-start justify-between gap-[12px] text-[14px] font-semibold text-ink">
                  {faq.questionBn || faq.question}
                  <span className="shrink-0 text-[18px] leading-none text-muted transition-transform group-open:rotate-45">+</span>
                </summary>
                <p className="mt-[8px] text-[14px] leading-relaxed text-ink">{faq.answerBn || faq.answer}</p>
              </details>
            ))}
          </div>
        )}
      </Section>

      <Section id="how-to-order" title={t('How to order')} action={editButton('how-to-order')}>
        {editing === 'how-to-order' && stored ? (
          <HowToOrderTab id={data.id} steps={stored.howToOrder} />
        ) : (
          <ol className="flex flex-col gap-[12px]">
            {data.howToOrder.map((step, index) => {
              const [head, ...rest] = step.split(':');
              return (
                <li key={`${index}-${step}`} className="flex gap-[12px]">
                  {/* The step number is quiet grey, like the panel icons: the gradient belongs to actions (owner, 2026-12-18). */}
                  <span className="flex size-[28px] shrink-0 items-center justify-center rounded-full bg-ink/5 text-[13px] font-bold text-muted">{index + 1}</span>
                  <p className="pt-[3px] text-[14px] leading-relaxed text-ink">
                    {rest.length ? (
                      <>
                        <span className="font-semibold text-ink">{head}</span>
                        {':' + rest.join(':')}
                      </>
                    ) : (
                      step
                    )}
                  </p>
                </li>
              );
            })}
          </ol>
        )}
      </Section>

      <Section id="review" title={`${t('Review of')} ${displayName}`}>
        <ServiceReviews mainServiceId={data.id} />
      </Section>

      <Section id="details" title={t('Details')} action={editButton('details')}>
        {editing === 'details' && stored ? (
          <DetailsTab kind="main" id={data.id} details={stored.details ?? ''} />
        ) : data.details ? (
          <p className="whitespace-pre-line text-[14px] leading-relaxed text-ink">{data.details}</p>
        ) : (
          <Empty text="No details have been added yet." />
        )}
      </Section>
    </div>
  );
}

const isImageSource = (value: string) => /^(https?:)?\//.test(value);

/* The main service's round picture: an uploaded image or Hugeicons icon link, or an old emoji. */
function ServicePicture({ source }: { source: string | null }) {
  return (
    <span className="flex size-[52px] shrink-0 items-center justify-center overflow-hidden rounded-full bg-secondary text-[24px]">
      {source && isImageSource(source) ? (
        // eslint-disable-next-line @next/next/no-img-element -- pictures come from arbitrary upload hosts
        <img src={source} alt="" className="size-full object-cover" />
      ) : (
        source ? <span aria-hidden>{source}</span> : <Skeleton className="size-full" />
      )}
    </span>
  );
}

function Section({ id, title, action, children }: { id: SectionId; title: string; action?: ReactNode; children: ReactNode }) {
  const t = useT();

  return (
    <section id={`main-service-section-${id}`} className="scroll-mt-[60px] rounded-[12px] border border-line p-[16px]">
      <div className="mb-[12px] flex items-center justify-between gap-[8px]">
        <h3 className="text-[18px] font-semibold text-ink">{t(title)}</h3>
        {action}
      </div>
      {children}
    </section>
  );
}

function Checklist({ title, items, isIncluded }: { title: string; items: string[]; isIncluded: boolean }) {
  const t = useT();
  if (items.length === 0) return null;
  return (
    <div className="mb-[12px]">
      <p className="mb-[6px] text-[15px] font-semibold text-ink">{t(title)}</p>
      <ul className="flex flex-col gap-[6px]">
        {items.map((item) => (
          <li key={item} className="flex items-start gap-[8px] text-[14px] text-ink">
            <HugeiconsIcon icon={isIncluded ? CheckmarkCircle02Icon : Cancel01Icon} size={18} className={`mt-[1px] shrink-0 ${isIncluded ? 'text-primary' : 'text-[#d64545]'}`} />
            {item}
          </li>
        ))}
      </ul>
    </div>
  );
}

const Empty = ({ text }: { text: string }) => {
  const t = useT();

  return <p className="text-[14px] text-muted">{t(text)}</p>;
};
