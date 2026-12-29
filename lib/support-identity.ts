import { CompanyProfile } from '@/services/company-profile.service';
import { showcaseOf } from '@/lib/company-showcase';
import { useLocalizedName } from '@/lib/i18n';

/*
 * What the Support chat calls itself to a client, partner or specialist: the picture, the head and the sub-head an
 * admin sets in Settings > Support, and nothing else (owner, 2026-12-18). Support and the company profile are two
 * separate identities: what is written for Support shows in Support, what is written for the company shows on the
 * company. A field left empty here shows as a skeleton, never the company's logo, name or tagline.
 * Every place a member sees Support (the chat header, the chat list row) reads it from here.
 *
 * An admin writes the head and the sub-head twice, in English and in Bangla (owner, 2026-12-29), so switching the
 * language switches what Support calls itself. A hook rather than a plain function, because that switch has to
 * redraw the chat: a missing Bangla line falls back to the English one.
 */
export function useSupportIdentity(company: CompanyProfile | null | undefined) {
  const l = useLocalizedName();
  const support = showcaseOf(company?.showcase).support;
  return {
    name: l(support.name, support.nameBn),
    tagline: l(support.tagline, support.taglineBn),
    logoUrl: support.logoUrl,
  };
}
