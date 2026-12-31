import type { PartnerPage } from '@/services/partner-page.service';

const since = (iso: string) => new Date(iso).toLocaleDateString('en-GB', { month: 'long', year: 'numeric' });

/**
 * The four numbers, as one white panel cut into cells by hairlines -- not four framed cards. Data never wears
 * the brand gradient here; it marks what to *do*, and on this page that is the one button below.
 */
export function PartnerStats({ profile }: { profile: PartnerPage }) {
  const cells: { label: string; value: string }[] = [
    { label: 'Jobs completed', value: String(profile.completedOrders) },
    { label: 'Rating', value: profile.rating > 0 ? profile.rating.toFixed(1) : '—' },
    { label: 'Experience', value: profile.experienceYears > 0 ? `${profile.experienceYears} yrs` : '—' },
    { label: 'On supeer since', value: since(profile.memberSince) },
  ];

  return (
    <section className="mx-auto w-full max-w-[560px]">
      <div className="grid grid-cols-2 gap-px overflow-hidden rounded-[12px] border border-line bg-line sm:grid-cols-4">
        {cells.map((cell) => (
          <div key={cell.label} className="flex flex-col items-center gap-[4px] bg-white px-[10px] py-[14px]">
            <span className="text-[15px] font-semibold leading-snug tracking-[-0.2px] text-ink">{cell.value}</span>
            <span className="text-center text-[13px] font-normal leading-relaxed text-muted">{cell.label}</span>
          </div>
        ))}
      </div>
    </section>
  );
}
