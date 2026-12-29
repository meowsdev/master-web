import { isDigital } from '@/lib/digital-order';
import { Order } from '@/types/order.types';

/*
 * The example wording the order forms show (owner, 2026-12-12). A placeholder has to fit the work: "replacing a capacitor" means nothing on a website, and "one more page" means nothing on an air conditioner. Each form reads
 * its example from here, so the two kinds stay right in one place.
 */
export interface WorkExamples {
  /** Extra Charge: one line of extra work added to the bill. */
  extraCharge: string;
  /** Costs the worker paid for (parts, tickets...). Digital work has none, but the editor is shared. */
  expense: string;
  /** Work Complete: what was done, in the worker's own words. */
  workNote: string;
  /** Send for revision: what the client says is wrong with the work. */
  revisionIssue: string;
}

const HOME_EXAMPLES: WorkExamples = {
  extraCharge: 'For example: replacing a capacitor',
  expense: 'For example: buying a capacitor',
  workNote: 'For example: the compressor capacitor was replaced and the AC is cooling. (Everyone can see this)',
  revisionIssue: 'e.g. the AC is not cooling again',
};

const DIGITAL_EXAMPLES: WorkExamples = {
  extraCharge: 'For example: adding one more page',
  expense: 'For example: buying a domain or hosting',
  workNote: 'For example: every page was built and uploaded to the hosting. (Everyone can see this)',
  revisionIssue: 'e.g. please change the logo colour and the font',
};

export const workExamples = (order: Pick<Order, 'serviceKind'>): WorkExamples => (isDigital(order) ? DIGITAL_EXAMPLES : HOME_EXAMPLES);
