import type { PartnerPageSkill } from '@/services/partner-page.service';

/** What they do, in the order they set it. A partner with no skill set yet shows nothing at all. */
export function PartnerSkills({ skills }: { skills: PartnerPageSkill[] }) {
  if (skills.length === 0) return null;

  return (
    <section className="mx-auto mt-[24px] w-full max-w-[560px]">
      <h2 className="text-[13px] font-semibold uppercase tracking-[0.5px] text-muted">What they do</h2>
      <ul className="mt-[10px] flex flex-wrap gap-[8px]">
        {skills.map((skill) => (
          <li key={skill.id} className="rounded-[10px] border border-chip bg-white px-[12px] py-[6px] text-[13px] font-normal leading-relaxed text-muted">
            {skill.name}
          </li>
        ))}
      </ul>
    </section>
  );
}
