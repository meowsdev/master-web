/*
 * What a payment method is called on screen, written once. Four files used to carry a copy, and they did not
 * agree: an advance showed "bKash" while the settlement of the same order showed "Online (bKash)".
 *
 * Two vocabularies, because they answer two different questions:
 *  - PAYMENT_METHOD_LABEL: the method's own name ("bKash"), for a row that already says it was paid online.
 *  - SETTLEMENT_METHOD_LABEL: how the whole order was settled ("Online (bKash)"), where cash and online stand
 *    side by side and the line has to say which it was.
 *
 * A screen names only the methods it can show, with paymentMethodLabelsFor(...): a method left out falls back
 * to the caller's own wording, exactly as before (BANK, for one, has never been labelled anywhere).
 */

/** The method's own name. */
export const PAYMENT_METHOD_LABEL = {
  CASH: 'Cash',
  ONLINE: 'Online',
  BKASH: 'bKash',
  NAGAD: 'Nagad',
  CARD: 'Card',
} as const satisfies Record<string, string>;

export type PaymentMethodKey = keyof typeof PAYMENT_METHOD_LABEL;

/** How the order was settled: the online methods carry the word "Online", so cash and online read apart. */
export const SETTLEMENT_METHOD_LABEL: Record<string, string> = {
  CASH: PAYMENT_METHOD_LABEL.CASH,
  ONLINE: PAYMENT_METHOD_LABEL.ONLINE,
  BKASH: `Online (${PAYMENT_METHOD_LABEL.BKASH})`,
  NAGAD: `Online (${PAYMENT_METHOD_LABEL.NAGAD})`,
  CARD: `Online (${PAYMENT_METHOD_LABEL.CARD})`,
};

/** The labels for just the methods one screen can show; every other method is left out, as before. */
export const paymentMethodLabelsFor = (...methods: PaymentMethodKey[]): Record<string, string> =>
  Object.fromEntries(methods.map((method) => [method, PAYMENT_METHOD_LABEL[method]]));
