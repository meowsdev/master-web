import type { SitePageKey } from '@/services/site-pages.service';

/*
 * Each Settings information page also has its own public address on the website (owner, 2026-12-08), opened without
 * logging in: the links SSLCommerz, Google Play / App Store, bKash and Nagad ask for in their forms, and the footer's
 * links. The folders under app/ have these same names.
 */
export const SITE_PAGE_PATH: Record<SitePageKey, string> = {
  ABOUT: '/about-us',
  CONTACT: '/contact-us',
  TERMS: '/terms-and-conditions',
  PRIVACY: '/privacy-policy',
  REFUND: '/refund-policy',
  DELIVERY: '/delivery-policy',
  DELETE_ACCOUNT: '/delete-account',
};

/** The footer's order: who we are and how to reach us, then the policies, then account deletion. */
export const FOOTER_PAGES: { key: SitePageKey; label: string }[] = [
  { key: 'ABOUT', label: 'About Us' },
  { key: 'CONTACT', label: 'Contact Us' },
  { key: 'TERMS', label: 'Terms & Conditions' },
  { key: 'PRIVACY', label: 'Privacy Policy' },
  { key: 'REFUND', label: 'Refund & Cancellation Policy' },
  { key: 'DELIVERY', label: 'Service Delivery Policy' },
  { key: 'DELETE_ACCOUNT', label: 'Delete Account' },
];

/** The full public address of a page on this website (for copying into a third party's form). */
export const sitePageUrl = (key: SitePageKey) => (typeof window === 'undefined' ? SITE_PAGE_PATH[key] : `${window.location.origin}${SITE_PAGE_PATH[key]}`);
