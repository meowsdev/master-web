import { IconSvgElement } from '@hugeicons/react';
import { Agreement01Icon, ContactBookIcon, DeliveryTruck01Icon, InformationCircleIcon, ReturnRequestIcon, SecurityLockIcon } from '@hugeicons/core-free-icons';
import { SitePageKey } from '@/services/site-pages.service';

/*
 * The website's information pages in Settings (owner, 2026-12-07; SSLCommerz asks for them): name, hint, icon, the
 * title a new page starts with, and a short guide shown greyed inside the empty fields.
 */
export const SITE_PAGES: { key: SitePageKey; name: string; hint: string; icon: IconSvgElement; defaultTitle: string; introHint: string }[] = [
  { key: 'ABOUT', name: 'About Us', hint: 'আমাদের সম্পর্কে: সাপোর্টেও এর শুরুর লেখা দেখায়', icon: InformationCircleIcon, defaultTitle: 'About Us', introHint: 'Welcome to ... We are a trusted service platform ... Our mission is ...' },
  { key: 'CONTACT', name: 'Contact Us', hint: 'ঠিকানা, ফোন, ইমেইল, সময়, হটলাইন, সোশ্যাল মিডিয়া', icon: ContactBookIcon, defaultTitle: 'Contact Us', introHint: 'Have questions or need assistance? Reach out to our support team ...' },
  { key: 'TERMS', name: 'Terms & Conditions', hint: 'শর্তাবলি: ব্যবহার, দাম, অর্ডার, আইন', icon: Agreement01Icon, defaultTitle: 'Terms & Conditions', introHint: 'By accessing and placing an order with ..., you agree to the terms below ...' },
  { key: 'PRIVACY', name: 'Privacy Policy', hint: 'গোপনীয়তা নীতি: কী তথ্য নিই, পেমেন্ট নিরাপত্তা', icon: SecurityLockIcon, defaultTitle: 'Privacy Policy', introHint: 'At ..., we respect your privacy and are committed to protecting your personal data ...' },
  { key: 'REFUND', name: 'Return & Refund Policy', hint: 'রিটার্ন ও রিফান্ড: কতদিনে, কীভাবে', icon: ReturnRequestIcon, defaultTitle: 'Return & Refund Policy', introHint: 'We want you to be completely satisfied ...' },
  { key: 'DELIVERY', name: 'Delivery Policy', hint: 'ডেলিভারি / সার্ভিস ডেলিভারি নীতি', icon: DeliveryTruck01Icon, defaultTitle: 'Service Delivery Policy', introHint: 'Upon confirmation, our service provider will reach you at the scheduled time ...' },
];

export const sitePageInfo = (key: string) => SITE_PAGES.find((page) => page.key === key);
