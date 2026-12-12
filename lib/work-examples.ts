import { isDigital } from '@/lib/digital-order';
import { Order } from '@/types/order.types';

/*
 * The example wording the order forms show (owner, 2026-12-12). A placeholder has to fit the work: "ক্যাপাসিটর
 * পরিবর্তন" means nothing on a website, and "বাড়তি একটি পেজ" means nothing on an air conditioner. Each form reads
 * its example from here, so the two kinds stay right in one place.
 */
export interface WorkExamples {
  /** Extra Charge: one line of extra work added to the bill. */
  extraCharge: string;
  /** Costs the worker paid for (parts, tickets...). Digital work has none, but the editor is shared. */
  expense: string;
  /** Work Complete: what was done, in the worker's own words. */
  workNote: string;
}

const HOME_EXAMPLES: WorkExamples = {
  extraCharge: 'যেমন: ক্যাপাসিটর পরিবর্তন',
  expense: 'যেমন: ক্যাপাসিটর কেনা',
  workNote: 'যেমন: কম্প্রেসার ক্যাপাসিটর বদলানো হয়েছে, এসি ঠান্ডা হচ্ছে। (সবাই দেখতে পাবে)',
};

const DIGITAL_EXAMPLES: WorkExamples = {
  extraCharge: 'যেমন: বাড়তি একটি পেজ যোগ করা',
  expense: 'যেমন: ডোমেইন বা হোস্টিং কেনা',
  workNote: 'যেমন: সব পেজ তৈরি করে হোস্টিংয়ে আপলোড করা হয়েছে। (সবাই দেখতে পাবে)',
};

export const workExamples = (order: Pick<Order, 'serviceKind'>): WorkExamples => (isDigital(order) ? DIGITAL_EXAMPLES : HOME_EXAMPLES);
