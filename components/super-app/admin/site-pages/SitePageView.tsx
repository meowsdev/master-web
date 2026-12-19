import { SitePageContact, SitePageSection } from '@/services/site-pages.service';
import { useT } from '@/lib/i18n';

/*
 * One information page as a visitor reads it: title, opening text, contact details (Contact Us), then each part.
 * Line breaks show as written. Used by the admin's preview now, and by the website's pages later.
 */
export function SitePageView({ page }: { page: { title: string; intro: string; sections: SitePageSection[]; contact?: SitePageContact | null } }) {
  const t = useT();
  const contactRows = page.contact
    ? [
        { label: 'Office Address', value: page.contact.address },
        { label: 'Phone', value: page.contact.phone },
        { label: 'Email', value: page.contact.email },
        { label: 'Support Hours', value: page.contact.hours },
      ].filter((row) => row.value.trim())
    : [];

  return (
    <article className="rounded-[12px] border border-line bg-white p-[16px] text-ink">
      <h2 className="text-[18px] font-bold tracking-[-0.3px]">{page.title || t('(no title)')}</h2>
      {page.intro && <p className="mt-[8px] whitespace-pre-line text-[14px] leading-relaxed">{page.intro}</p>}
      {contactRows.length > 0 && (
        <dl className="mt-[12px] flex flex-col gap-[6px]">
          {contactRows.map((row) => (
            <div key={row.label} className="text-[14px] leading-relaxed">
              <dt className="inline font-semibold">{t(row.label)}: </dt>
              <dd className="inline whitespace-pre-line">{row.value}</dd>
            </div>
          ))}
        </dl>
      )}
      {page.sections.map((section, index) => (
        <section key={index} className="mt-[14px]">
          {section.heading && <h3 className="text-[15px] font-semibold">{section.heading}</h3>}
          {section.body && <p className="mt-[4px] whitespace-pre-line text-[14px] leading-relaxed">{section.body}</p>}
        </section>
      ))}
    </article>
  );
}
