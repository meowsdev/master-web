import { IconSvgElement } from '@hugeicons/react';
import { Agreement01Icon, ContactBookIcon, DeliveryTruck01Icon, InformationCircleIcon, ReturnRequestIcon, SecurityLockIcon, UserRemove01Icon } from '@hugeicons/core-free-icons';
import { SitePageKey } from '@/services/site-pages.service';

/*
 * The website's information pages in Settings (owner, 2026-12-07; SSLCommerz asks for them): name, hint, icon, the
 * title a new page starts with, and a short guide shown greyed inside the empty fields. Each also has its own public
 * link (lib/site-page-links.ts). 2026-12-08: Return & Refund became Refund & Cancellation (a service has nothing to
 * return; its cancel rules matter), and Delete Account was added (Google Play / App Store ask for it).
 */
export const SITE_PAGES: { key: SitePageKey; name: string; hint: string; icon: IconSvgElement; defaultTitle: string; introHint: string }[] = [
<<<<<<< Updated upstream
  { key: 'ABOUT', name: 'About Us', hint: 'আমাদের সম্পর্কে: সাপোর্টেও এর শুরুর লেখা দেখায়', icon: InformationCircleIcon, defaultTitle: 'About Us', introHint: 'Welcome to ... We are a trusted service platform ... Our mission is ...' },
  { key: 'CONTACT', name: 'Contact Us', hint: 'ঠিকানা, ফোন, ইমেইল, সময়, হটলাইন, সোশ্যাল মিডিয়া', icon: ContactBookIcon, defaultTitle: 'Contact Us', introHint: 'Have questions or need assistance? Reach out to our support team ...' },
  { key: 'TERMS', name: 'Terms & Conditions', hint: 'শর্তাবলি: ব্যবহার, দাম, অর্ডার, আইন', icon: Agreement01Icon, defaultTitle: 'Terms & Conditions', introHint: 'By accessing and placing an order with ..., you agree to the terms below ...' },
  { key: 'PRIVACY', name: 'Privacy Policy', hint: 'গোপনীয়তা নীতি: কী তথ্য নিই, পেমেন্ট নিরাপত্তা', icon: SecurityLockIcon, defaultTitle: 'Privacy Policy', introHint: 'At ..., we respect your privacy and are committed to protecting your personal data ...' },
  { key: 'REFUND', name: 'Refund & Cancellation Policy', hint: 'ক্যান্সেল ও রিফান্ড: কখন, কত টাকা, কতদিনে', icon: ReturnRequestIcon, defaultTitle: 'Refund & Cancellation Policy', introHint: 'You can cancel an order before the partner starts the work ... Refunds of online payments are sent back to the same bKash / Nagad / card within ... working days ...' },
  { key: 'DELIVERY', name: 'Service Delivery Policy', hint: 'পার্টনার কখন, কীভাবে সার্ভিস দেন', icon: DeliveryTruck01Icon, defaultTitle: 'Service Delivery Policy', introHint: 'Upon confirmation, our service partner will reach you at the scheduled time ...' },
  { key: 'DELETE_ACCOUNT', name: 'Delete Account', hint: 'অ্যাকাউন্ট ও তথ্য মুছতে চাইলে কী করবেন (Google Play চায়)', icon: UserRemove01Icon, defaultTitle: 'Delete Your Account', introHint: 'To delete your account and personal data, message us in the app’s Support chat or email ... from your registered number. We delete your profile, addresses and chats within ... days. Order and payment records are kept for ... as the law requires ...' },
=======
  { key: 'ABOUT', name: 'About Us', hint: 'About us: its opening text also shows in Support', icon: InformationCircleIcon, defaultTitle: 'About Us', introHint: 'Welcome to ... We are a trusted service platform ... Our mission is ...' },
  { key: 'CONTACT', name: 'Contact Us', hint: 'Address, phone, email, hours, hotline, social media', icon: ContactBookIcon, defaultTitle: 'Contact Us', introHint: 'Have questions or need assistance? Reach out to our support team ...' },
  { key: 'TERMS', name: 'Terms & Conditions', hint: 'Terms: use, prices, orders, law', icon: Agreement01Icon, defaultTitle: 'Terms & Conditions', introHint: 'By accessing and placing an order with ..., you agree to the terms below ...' },
  { key: 'PRIVACY', name: 'Privacy Policy', hint: 'Privacy policy: what data we take, payment security', icon: SecurityLockIcon, defaultTitle: 'Privacy Policy', introHint: 'At ..., we respect your privacy and are committed to protecting your personal data ...' },
  { key: 'REFUND', name: 'Refund & Cancellation Policy', hint: 'Cancellation and refunds: when, how much, in how many days', icon: ReturnRequestIcon, defaultTitle: 'Refund & Cancellation Policy', introHint: 'You can cancel an order before the partner starts the work ... Refunds of online payments are sent back to the same bKash / Nagad / card within ... working days ...' },
  { key: 'DELIVERY', name: 'Service Delivery Policy', hint: 'When and how a partner delivers the service', icon: DeliveryTruck01Icon, defaultTitle: 'Service Delivery Policy', introHint: 'Upon confirmation, our service partner will reach you at the scheduled time ...' },
  { key: 'DELETE_ACCOUNT', name: 'Delete Account', hint: 'What to do to delete an account and its data (Google Play requires it)', icon: UserRemove01Icon, defaultTitle: 'Delete Your Account', introHint: 'To delete your account and personal data, message us in the app’s Support chat or email ... from your registered number. We delete your profile, addresses and chats within ... days. Order and payment records are kept for ... as the law requires ...' },
>>>>>>> Stashed changes
];

export const sitePageInfo = (key: string) => SITE_PAGES.find((page) => page.key === key);
