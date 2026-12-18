import { CompanyProfile } from '@/services/company-profile.service';
import { showcaseOf } from '@/lib/company-showcase';

/*
 * What the Support chat calls itself to a client, partner or specialist: the picture, the head and the sub-head an
 * admin sets in Settings > Support, and nothing else (owner, 2026-12-18). Support and the company profile are two
 * separate identities: what is written for Support shows in Support, what is written for the company shows on the
 * company. A field left empty here shows as a skeleton, never the company's logo, name or tagline.
 * Every place a member sees Support (the chat header, the chat list row) reads it from here.
 */
export function supportIdentity(company: CompanyProfile | null | undefined) {
  const support = showcaseOf(company?.showcase).support;
  return {
    name: support.name,
    tagline: support.tagline,
    logoUrl: support.logoUrl,
  };
}
