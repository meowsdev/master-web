import type { CompanyProfile } from '@/services/company-profile.service';
// The brand line under the logo is the browser tab's title line (lib/brand.ts), never the Company Profile's tagline.
import { BRAND_NAME, BRAND_TAGLINE } from '@/lib/brand';
import { QUOTE_ITEM_TYPE_LABEL } from '@/components/super-app/order-chat/QuoteItemsEditor';
import type { OrderQuote, OrderQuoteItem } from '@/types/catalog.types';
import type { Order } from '@/types/order.types';
import type { ExtraChargeRequest } from '@/types/extra-charge.types';

interface QuotationApproval {
  name: string | null;
  at: string;
}

/** What the printed memo shows: an order's quotation (one sent price) with the order's people and place. */
export interface QuotationMemo {
  /** The order's reference, e.g. #A94K2B, with the price's version when it was edited. */
  code: string;
  issuedAt: string;
  serviceName: string | null;
  customerName: string | null;
  customerAddress: string | null;
  providerName: string | null;
  /** The header, as on the invoice: the provider's phone and photo, the customer's phone. Optional: older callers. */
  providerPhone?: string | null;
  providerPhoto?: string | null;
  customerPhone?: string | null;
  /** PENDING (waiting for the customer), ACCEPTED or REJECTED: the stamp. */
  status?: string;
  items: OrderQuoteItem[];
  totalAmount: number;
  optionalAmount: number;
  note: string | null;
  /** The provider's side signs by sending it; the customer's by accepting it. */
  providerApproval: QuotationApproval | null;
  customerApproval: QuotationApproval | null;
}

/** An order's sent price as a memo. `version` is its place among the prices sent (1 = the first). */
export function memoFromOrderQuote(order: Order, quote: OrderQuote, version: number): QuotationMemo {
  const optionalAmount = quote.items.filter((item) => item.isOptional).reduce((sum, item) => sum + Number(item.amount), 0);
  const providerName = order.provider?.companyName || order.provider?.user?.name || null;
  return {
    code: `#${order.referenceCode}${version > 1 ? ` · v${version}` : ''}`,
    issuedAt: quote.createdAt,
    serviceName: order.bookingDetail?.subServiceName || order.service?.name || null,
    customerName: order.customer?.user?.name ?? null,
    customerAddress: order.bookingDetail?.addressDetail ?? null,
    providerName,
    providerPhone: userPhone(order.provider?.user),
    providerPhoto: order.provider?.user?.profilePhoto ?? null,
    customerPhone: userPhone(order.customer?.user),
    status: quote.status,
    items: quote.items,
    totalAmount: Number(quote.totalAmount),
    optionalAmount,
    note: quote.note ?? null,
    providerApproval: { name: providerName, at: quote.createdAt },
    customerApproval: quote.status === 'ACCEPTED' && quote.respondedAt ? { name: order.customer?.user?.name ?? null, at: quote.respondedAt } : null,
  };
}

/*
 * A quotation printed as a memo, for "Download PDF": the page opens in a new tab and the browser's print dialog
 * comes up, where "Save as PDF" saves it. The browser lays out Bangla text itself, so it prints correctly, and the
 * PDF keeps real text. Every value is escaped: names and items are typed by people.
 */

const escapeHtml = (value: string | number | null | undefined) =>
  String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');

/** Only http(s) image addresses go into the page. */
const safeImageUrl = (url: string | null | undefined) => (url && /^https?:\/\//i.test(url) ? url : null);

const money = (amount: number) => `৳${amount.toLocaleString('en-US', { minimumFractionDigits: 0, maximumFractionDigits: 2 })}`;

const formatDate = (iso: string) => new Date(iso).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });

/** The memo page's look, shared by the quotation and the invoice so both print the same way. */
const MEMO_STYLE = `
  @page { size: A4; margin: 14mm; }
  * { box-sizing: border-box; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
  body { margin: 0; background: #F7F5F3; color: #202939; font-family: "Noto Sans Bengali", "Nirmala UI", system-ui, sans-serif; font-size: 13px; line-height: 1.45; }
  .page { max-width: 800px; margin: 16px auto; background: #fff; padding: 32px; border-radius: 12px; }
  .head { display: flex; flex-direction: column; align-items: center; text-align: center; gap: 4px; padding-bottom: 16px; border-bottom: 2px solid #38C792; }
  .logo { width: 84px; height: 84px; object-fit: contain; }
  .company { font-size: 22px; font-weight: 700; margin: 4px 0 0; }
  .muted { color: #697586; }
  .small { font-size: 11px; }
  .doc-title { display: flex; justify-content: space-between; align-items: flex-end; margin: 20px 0 12px; gap: 16px; flex-wrap: wrap; }
  .doc-title h1 { margin: 0; font-size: 20px; letter-spacing: 1px; color: #38C792; }
  .meta { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 6px 24px; padding: 12px 14px; background: #F7F5F3; border-radius: 10px; }
  .meta b { display: inline-block; min-width: 92px; color: #697586; font-weight: 600; }
  h2 { font-size: 14px; margin: 20px 0 8px; }
  table { width: 100%; border-collapse: collapse; }
  th { text-align: left; font-size: 12px; color: #697586; font-weight: 600; border-bottom: 1px solid #CECECE; padding: 8px 6px; }
  td { border-bottom: 1px solid #F7F5F3; padding: 8px 6px; vertical-align: top; }
  .num { width: 28px; color: #697586; }
  .right { text-align: right; white-space: nowrap; }
  .item-name { font-weight: 600; }
  .totals { margin-left: auto; margin-top: 12px; width: min(100%, 320px); }
  .totals div { display: flex; justify-content: space-between; padding: 6px 0; }
  .totals .grand { border-top: 2px solid #202939; font-size: 16px; font-weight: 700; margin-top: 4px; padding-top: 8px; }
  .note { margin-top: 16px; padding: 10px 12px; border-left: 3px solid #38C792; background: #F7F5F3; border-radius: 6px; white-space: pre-wrap; }
  .signs { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 40px; margin-top: 48px; }
  .sign { display: flex; flex-direction: column; gap: 6px; }
  .sign-mark { min-height: 54px; display: flex; flex-direction: column; justify-content: flex-end; font-size: 12px; }
  .approved { color: #38C792; font-weight: 700; }
  .sign-line { border-top: 1px solid #202939; }
  .sign-title { font-weight: 600; }
  .foot { margin-top: 28px; text-align: center; font-size: 11px; color: #697586; }
  .actions { max-width: 800px; margin: 16px auto 0; display: flex; justify-content: flex-end; gap: 8px; padding: 0 16px; }
  .actions button { height: 40px; padding: 0 16px; border-radius: 10px; border: 0; background: #38C792; background-image: linear-gradient(to bottom right, #FFD60C 6%, #38C792 52%, #3388FE 94%); color: #fff; font-family: inherit; font-size: 14px; font-weight: 600; cursor: pointer; }
  @media (max-width: 600px) { .page { padding: 18px; margin: 8px; } .meta, .signs { grid-template-columns: 1fr; } th, td { padding: 6px 4px; font-size: 11px; } }
  @media print { body { background: #fff; } .page { margin: 0; padding: 0; max-width: none; border-radius: 0; } .actions { display: none; } }
`;

/** The app's own font (Noto Sans Bengali, Bangla and English), so the memo looks like the app. */
const MEMO_FONT = `<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Noto+Sans+Bengali:wght@400;500;600;700;800&display=swap" />`;

/** Waits for the pictures, then brings up the print dialog. */
const MEMO_PRINT_SCRIPT = `  <script>
    (function () {
      var images = Array.prototype.slice.call(document.images);
      var waitFor = images.map(function (img) {
        return img.complete ? Promise.resolve() : new Promise(function (done) { img.onload = img.onerror = done; });
      });
      // The brand font too (at most 3 seconds: offline, the page prints in the computer's own font).
      if (document.fonts && document.fonts.ready) waitFor.push(Promise.race([document.fonts.ready, new Promise(function (done) { setTimeout(done, 3000); })]));
      Promise.all(waitFor).then(function () { setTimeout(function () { window.print(); }, 250); });
    })();
  </script>`;

/*
 * The quotation is the invoice's page with a quotation's content: the same header (the provider's photo and details,
 * "Quotation" and the order on the right), the same facts row, people, one table, sums and the "Powered by" signature.
 * Only the items change. Instead of PAID the stamp says where the price stands: ESTIMATE while the customer has not
 * answered, ACCEPTED (green) or DECLINED (red).
 */
const QUOTE_STAMP: Record<string, { text: string; className: string }> = {
  ACCEPTED: { text: 'ACCEPTED', className: 'paid' },
  REJECTED: { text: 'DECLINED', className: 'due' },
  // A newer price took its place.
  REPLACED: { text: 'REPLACED', className: 'estimate' },
};

export function quotationMemoHtml(quotation: QuotationMemo, company: CompanyProfile | null | undefined): string {
  const origin = typeof window !== 'undefined' ? window.location.origin : '';
  const logo = safeImageUrl(company?.logoUrl) ?? safeImageUrl(`${origin}/brand/icon.svg`);
  const photo = safeImageUrl(quotation.providerPhoto);
  const providerName = quotation.providerName || 'Service provider';
  const needed = quotation.items.filter((item) => !item.isOptional);
  const optional = quotation.items.filter((item) => item.isOptional);
  const stamp = QUOTE_STAMP[quotation.status ?? ''] ?? { text: 'ESTIMATE', className: 'estimate' };

  const rows = (list: OrderQuoteItem[], startAt: number) =>
    list
      .map((item, index) => {
        const detail = [item.purpose, item.type ? QUOTE_ITEM_TYPE_LABEL[item.type] : null].filter(Boolean).join(' · ');
        return `
        <tr>
          <td class="num muted">${startAt + index}</td>
          <td><div class="item-name">${escapeHtml(item.label)}</div>${detail ? `<div class="muted small">${escapeHtml(detail)}</div>` : ''}</td>
          <td class="right">${escapeHtml(item.quantity ?? 1)}</td>
          <td class="right">${escapeHtml(money(Number(item.unitPrice ?? item.amount)))}</td>
          <td class="right">${escapeHtml(money(Number(item.amount)))}</td>
        </tr>`;
      })
      .join('');

  const statusLines = [
    quotation.providerApproval ? `${escapeHtml(providerName)} পাঠিয়েছেন · ${escapeHtml(formatDate(quotation.providerApproval.at))}` : '',
    quotation.customerApproval
      ? `${escapeHtml(quotation.customerApproval.name || 'কাস্টমার')} অনুমোদন করেছেন · ${escapeHtml(formatDate(quotation.customerApproval.at))}`
      : quotation.status === 'REJECTED'
        ? 'কাস্টমার এই দাম নেননি'
        : quotation.status === 'REPLACED'
          ? 'এর জায়গায় নতুন দাম পাঠানো হয়েছে'
          : 'কাস্টমারের অনুমোদনের অপেক্ষায়',
  ].filter(Boolean);

  const fact = (label: string, value: string) => `<div><div class="label">${escapeHtml(label)}</div><div class="fact-value">${escapeHtml(value)}</div></div>`;
  const statusText = quotation.status === 'ACCEPTED' ? 'Accepted' : quotation.status === 'REJECTED' ? 'Declined' : quotation.status === 'REPLACED' ? 'Replaced' : 'Awaiting approval';

  return `<!doctype html>
<html lang="bn">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<title>${escapeHtml(quotation.code)} - Quotation</title>
${MEMO_FONT}
<style>${MEMO_STYLE}${INVOICE_STYLE}</style>
</head>
<body>
  <div class="actions"><button type="button" onclick="window.print()">Download PDF / Print</button></div>
  <div class="page inv">
    <header class="inv-top">
      <div class="seller">
        ${photo ? `<img class="seller-photo" src="${escapeHtml(photo)}" alt="" />` : `<div class="seller-initial">${escapeHtml(providerName.charAt(0).toUpperCase())}</div>`}
        <div>
          <div class="seller-name">${escapeHtml(providerName)}</div>
          <div>Service provider</div>
          ${quotation.providerPhone ? `<div>${escapeHtml(quotation.providerPhone)}</div>` : ''}
        </div>
      </div>
      <div class="inv-title-box">
        <h1 class="inv-heading">Quotation</h1>
        <div class="inv-number">${escapeHtml(quotation.code)}</div>
      </div>
    </header>

    <section class="facts">
      ${fact('Quotation date', formatDate(quotation.issuedAt))}
      ${fact('Order', quotation.code)}
      ${fact('Status', statusText)}
      ${fact('Amount', money(quotation.totalAmount))}
    </section>

    <section class="parties">
      <div>
        <div class="label">Quoted for</div>
        <div class="party-name">${escapeHtml(quotation.customerName || 'Customer')}</div>
        ${quotation.customerPhone ? `<div class="party-line">${escapeHtml(quotation.customerPhone)}</div>` : ''}
        ${quotation.customerAddress ? `<div class="party-line">${escapeHtml(quotation.customerAddress)}</div>` : ''}
      </div>
      <div>
        <div class="label">Service</div>
        <div class="party-name">${escapeHtml(quotation.serviceName || 'Service')}</div>
      </div>
    </section>

    <table>
      <thead>
        <tr><th class="num">#</th><th>বিবরণ</th><th class="right">পরিমাণ</th><th class="right">দর</th><th class="right">মোট</th></tr>
      </thead>
      <tbody>${rows(needed, 1)}${optional.length > 0 ? `<tr class="group-row"><td></td><td colspan="4">যা লাগতে পারে (প্রয়োজন হলে)</td></tr>${rows(optional, needed.length + 1)}` : ''}</tbody>
    </table>

    <section class="bottom">
      <div class="stamp-area">
        <span class="stamp ${stamp.className}">${stamp.text}</span>
        <div class="pay-lines">${statusLines.map((line) => `<div>${line}</div>`).join('')}</div>
        ${quotation.note ? `<div class="quote-note">${escapeHtml(quotation.note)}</div>` : ''}
      </div>
      <div class="sums">
        <div><span class="muted">যা লাগবে</span><span>${escapeHtml(money(quotation.totalAmount))}</span></div>
        <div class="total"><span>Total</span><span>${escapeHtml(money(quotation.totalAmount))}</span></div>
        ${optional.length > 0 ? `<div><span class="muted">প্রয়োজন হলে, আরও</span><span>${escapeHtml(money(quotation.optionalAmount))}</span></div><div class="balance"><span>সব লাগলে সর্বোচ্চ</span><span>${escapeHtml(money(quotation.totalAmount + quotation.optionalAmount))}</span></div>` : ''}
      </div>
    </section>

    <footer class="inv-foot">
      <div>
        <div class="thanks">আমাদের সেবা বেছে নেওয়ার জন্য ধন্যবাদ।</div>
        <div class="fine">This quotation is an estimate from the service provider above. The final bill may differ if the work changes. ${BRAND_NAME} is the platform that connected the customer and the provider.</div>
      </div>
      <div class="signature">
        <div class="powered">Powered by:</div>
        <div class="full-logo">${logo ? `<img src="${escapeHtml(logo)}" alt="" />` : ''}<span>${BRAND_NAME}</span></div>
        <div class="sign-rule"></div>
        <div class="sign-caption">${escapeHtml(BRAND_TAGLINE)}</div>
      </div>
    </footer>
  </div>
${MEMO_PRINT_SCRIPT}
</body>
</html>`;
}

/**
 * Opens the memo in a new tab, which brings up the print dialog ("Save as PDF"). Call it straight from a click so
 * the browser allows the tab. Returns false when the tab was blocked.
 */
export function openQuotationPdf(quotation: QuotationMemo, company: CompanyProfile | null | undefined): boolean {
  return openMemoTab(quotationMemoHtml(quotation, company));
}

/** Opens a memo page in a new tab (call it straight from a click). False when the tab was blocked. */
function openMemoTab(html: string): boolean {
  const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const tab = window.open(url, '_blank');
  // The tab reads the page right away; the address can go once it has had time to load.
  setTimeout(() => URL.revokeObjectURL(url), 60_000);
  return tab !== null;
}

/* ------------------------------------------------------------------------------------------------------------------
 * Invoice: the same memo page, for a completed order. Built from what is already on the order (its people, the
 * accepted price or the booked lines, every approved Extra Charge, the payments), so nothing new is typed or saved:
 * anyone on the order can print it again at any time. The provider is the seller and leads the page; the platform
 * only connected the two sides, so it signs in the bottom corner ("Powered by SupeerApp" over the full logo).
 * ---------------------------------------------------------------------------------------------------------------- */

interface InvoiceLine {
  label: string;
  detail: string | null;
  quantity: number;
  unitPrice: number;
  amount: number;
}

interface InvoiceExtra {
  at: string;
  lines: InvoiceLine[];
  total: number;
}

export interface InvoiceMemo {
  code: string;
  generatedAt: string;
  completedAt: string | null;
  serviceName: string | null;
  provider: { name: string; phone: string | null; photo: string | null };
  technicianName: string | null;
  customer: { name: string; phone: string | null; address: string | null };
  /** The main job: the accepted quotation's lines, or the lines booked with the order. */
  baseLines: InvoiceLine[];
  baseTotal: number;
  /** Approved Extra Charges, oldest first, each with its own lines. */
  extras: InvoiceExtra[];
  extrasTotal: number;
  /** The order's own total minus base + extras (a price edit, a discount); 0 when they agree. */
  adjustment: number;
  /** The order's total as the backend keeps it: the invoice never computes its own. */
  grandTotal: number;
  advances: Array<{ at: string; method: string; amount: number }>;
  /** Paid when the job was completed (the rest of the bill after the advances). */
  paidAtCompletion: number;
  paymentMode: string | null;
  tip: number;
  due: number;
}

const toNumber = (value: string | number | null | undefined) => {
  const number = Number(value ?? 0);
  return Number.isFinite(number) ? number : 0;
};

const sumOf = (lines: InvoiceLine[]) => lines.reduce((sum, line) => sum + line.amount, 0);

const userPhone = (user: { mobileNumber?: string | null; maskedPhone?: string } | undefined) => user?.mobileNumber || user?.maskedPhone || null;

/** A completed order as an invoice. `quotes` and `extraCharges` are the order's lists as the app already loads them. */
export function invoiceFromOrder(order: Order, quotes: OrderQuote[], extraCharges: ExtraChargeRequest[]): InvoiceMemo {
  const accepted = [...quotes].reverse().find((quote) => quote.status === 'ACCEPTED');
  let baseLines: InvoiceLine[];
  if (accepted) {
    baseLines = accepted.items
      .filter((item) => !item.isOptional)
      .map((item) => ({
        label: item.label,
        detail: item.purpose || (item.type ? QUOTE_ITEM_TYPE_LABEL[item.type] : null),
        quantity: toNumber(item.quantity ?? 1) || 1,
        unitPrice: toNumber(item.unitPrice ?? item.amount),
        amount: toNumber(item.amount),
      }));
  } else {
    baseLines = (order.bookingDetail?.priceBreakdown ?? []).map((line) => ({
      label: line.label,
      detail: null,
      quantity: toNumber(line.count) || 1,
      unitPrice: toNumber(line.unitPrice),
      amount: toNumber(line.amount),
    }));
  }
  const serviceName = order.bookingDetail?.subServiceName || order.service?.name || null;
  if (baseLines.length === 0) {
    const price = toNumber(order.originalPrice);
    baseLines = [{ label: serviceName || 'Service', detail: null, quantity: 1, unitPrice: price, amount: price }];
  }

  const extras: InvoiceExtra[] = extraCharges
    .filter((request) => request.status === 'APPROVED')
    .sort((first, second) => first.createdAt.localeCompare(second.createdAt))
    .map((request) => ({
      at: request.createdAt,
      lines: (request.items ?? []).map((item) => ({ label: item.label, detail: null, quantity: 1, unitPrice: toNumber(item.amount), amount: toNumber(item.amount) })),
      total: toNumber(request.totalAmount),
    }));

  const baseTotal = sumOf(baseLines);
  const extrasTotal = extras.reduce((sum, extra) => sum + extra.total, 0);
  const grandTotal = toNumber(order.totalPrice);
  // Rounded to paisa so floating point never shows a ৳0 adjustment.
  const adjustment = Math.round((grandTotal - baseTotal - extrasTotal) * 100) / 100;

  const advances = (order.advancePayments ?? []).map((payment) => ({ at: payment.createdAt, method: payment.method, amount: toNumber(payment.amount) }));
  const advancesTotal = advances.reduce((sum, advance) => sum + advance.amount, 0);
  // The backend records the whole bill as paid at settlement (advances included), so only the rest is new money.
  const paidAtCompletion = Math.max(0, Math.round((toNumber(order.paymentAndTip?.serviceAmountPaid) - advancesTotal) * 100) / 100);

  return {
    code: `#${order.referenceCode}`,
    generatedAt: new Date().toISOString(),
    completedAt: order.completedAt ?? null,
    serviceName,
    provider: {
      name: order.provider?.companyName || order.provider?.user?.name || order.provider?.user?.username || 'Service provider',
      phone: userPhone(order.provider?.user),
      photo: order.provider?.user?.profilePhoto ?? null,
    },
    technicianName: order.technician?.user?.name || order.technician?.user?.username || null,
    customer: {
      name: order.customer?.user?.name || order.customer?.user?.username || 'Customer',
      phone: userPhone(order.customer?.user),
      address: order.bookingDetail?.addressDetail ?? null,
    },
    baseLines,
    baseTotal,
    extras,
    extrasTotal,
    adjustment,
    grandTotal,
    advances,
    paidAtCompletion,
    paymentMode: order.paymentAndTip?.paymentMode ?? null,
    tip: toNumber(order.paymentAndTip?.tipAmount),
    due: toNumber(order.dueAmount),
  };
}

/* The invoice reads like a business's paper invoice: black text on white, thin rules, plenty of space. Colour is kept
   for meaning only: the brand logo, and the PAID (green) or DUE (red) stamp. */

const INVOICE_STYLE = `
  .inv { padding: 48px 52px; }
  .inv-top { display: flex; justify-content: space-between; align-items: center; gap: 24px; }
  .seller { display: flex; align-items: center; gap: 14px; min-width: 0; font-size: 12.5px; color: #697586; line-height: 1.6; }
  .seller-photo { width: 56px; height: 56px; flex-shrink: 0; border-radius: 50%; object-fit: cover; border: 1px solid #E5E5E5; }
  .seller-initial { width: 56px; height: 56px; flex-shrink: 0; border-radius: 50%; background: #F7F5F3; border: 1px solid #E5E5E5; color: #202939; display: flex; align-items: center; justify-content: center; font-size: 22px; font-weight: 700; }
  .seller-name { color: #202939; font-size: 16px; font-weight: 700; }
  .inv-title-box { text-align: right; flex-shrink: 0; }
  .inv-heading { margin: 0; font-size: 30px; font-weight: 700; letter-spacing: -0.5px; line-height: 1.1; }
  .inv-number { margin-top: 4px; color: #697586; font-size: 14px; }
  .facts { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 16px; margin: 36px 0 28px; }
  .label { font-size: 10.5px; font-weight: 600; letter-spacing: 0.8px; text-transform: uppercase; color: #697586; margin-bottom: 4px; }
  .fact-value { font-weight: 600; }
  .parties { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 32px; padding: 20px 0; border-top: 1px solid #E5E5E5; border-bottom: 1px solid #E5E5E5; }
  .party-name { font-size: 14px; font-weight: 700; margin-bottom: 2px; }
  .party-line { color: #4b5565; font-size: 12.5px; }
  .inv table { margin-top: 28px; }
  .inv th { font-size: 10.5px; font-weight: 600; letter-spacing: 0.8px; text-transform: uppercase; color: #697586; border-bottom: 1px solid #202939; padding: 0 0 8px; }
  .inv td { border-bottom: 1px solid #E5E5E5; padding: 12px 0; }
  .inv th.right, .inv td.right { padding-left: 16px; }
  .inv .num { width: 26px; }
  .group-row td { padding: 18px 0 6px; border-bottom: 0; font-size: 11.5px; font-weight: 600; color: #697586; }
  .bottom { display: flex; justify-content: space-between; align-items: flex-start; gap: 32px; margin-top: 24px; }
  .stamp-area { padding-top: 6px; min-width: 0; }
  .stamp { display: inline-block; padding: 4px 14px; border: 2px solid currentColor; border-radius: 6px; font-size: 15px; font-weight: 800; letter-spacing: 3px; transform: rotate(-6deg); opacity: 0.85; }
  .stamp.paid { color: #38C792; }
  .stamp.due { color: #d64545; }
  .stamp.estimate { color: #697586; }
  .quote-note { margin-top: 14px; max-width: 340px; padding-left: 10px; border-left: 2px solid #E5E5E5; font-size: 12px; color: #4b5565; white-space: pre-wrap; }
  .pay-lines { margin-top: 14px; font-size: 12px; color: #697586; line-height: 1.7; }
  .sums { width: min(100%, 300px); flex-shrink: 0; }
  .sums div { display: flex; justify-content: space-between; gap: 16px; padding: 5px 0; }
  .sums .total { margin-top: 6px; padding-top: 10px; border-top: 1px solid #202939; font-size: 16px; font-weight: 700; }
  .sums .balance { margin-top: 4px; padding: 10px 0 0; border-top: 1px solid #E5E5E5; font-weight: 700; }
  .inv-foot { display: flex; justify-content: space-between; align-items: flex-end; gap: 32px; margin-top: 64px; }
  .thanks { font-weight: 600; }
  .fine { max-width: 340px; margin-top: 4px; font-size: 11px; color: #697586; }
  .signature { display: flex; flex-direction: column; align-items: flex-end; flex-shrink: 0; }
  .powered { font-size: 11px; color: #697586; }
  .full-logo { display: flex; align-items: center; gap: 7px; margin-top: 6px; }
  .full-logo img { width: 28px; height: 28px; object-fit: contain; }
  .full-logo span { font-size: 19px; font-weight: 700; letter-spacing: -0.4px; }
  .sign-rule { width: 190px; margin-top: 8px; border-top: 1px solid #202939; }
  .sign-caption { margin-top: 4px; font-size: 10.5px; color: #697586; }
  @media (max-width: 600px) {
    .inv { padding: 24px 18px; }
    .inv-top, .bottom, .inv-foot { flex-direction: column; align-items: stretch; }
    .inv-title-box { text-align: left; }
    .facts { grid-template-columns: repeat(2, minmax(0, 1fr)); }
    .parties { grid-template-columns: 1fr; gap: 16px; }
    .sums { width: 100%; }
    .signature { align-items: flex-start; }
  }
  @media print { .inv { padding: 0; } }
`;

const METHOD_LABEL: Record<string, string> = { CASH: 'Cash', ONLINE: 'Online', BKASH: 'bKash', NAGAD: 'Nagad' };
const methodLabel = (method: string | null) => (method ? (METHOD_LABEL[method.toUpperCase()] ?? method) : '');

export function invoiceMemoHtml(invoice: InvoiceMemo, company: CompanyProfile | null | undefined): string {
  // The brand heart: the logo uploaded on the Company Profile (the one the app shows), else the built-in one.
  const origin = typeof window !== 'undefined' ? window.location.origin : '';
  const logo = safeImageUrl(company?.logoUrl) ?? safeImageUrl(`${origin}/brand/icon.svg`);
  const photo = safeImageUrl(invoice.provider.photo);

  const rows = (lines: InvoiceLine[], startAt: number) =>
    lines
      .map(
        (line, index) => `
        <tr>
          <td class="num muted">${startAt + index}</td>
          <td><div class="item-name">${escapeHtml(line.label)}</div>${line.detail ? `<div class="muted small">${escapeHtml(line.detail)}</div>` : ''}</td>
          <td class="right">${escapeHtml(line.quantity)}</td>
          <td class="right">${escapeHtml(money(line.unitPrice))}</td>
          <td class="right">${escapeHtml(money(line.amount))}</td>
        </tr>`,
      )
      .join('');

  // One table: the main job, then each approved extra charge under its own small heading.
  let lineNumber = invoice.baseLines.length + 1;
  const extraRows = invoice.extras
    .map((extra, index) => {
      const html = `<tr class="group-row"><td></td><td colspan="4">অতিরিক্ত খরচ ${index + 1} · ${escapeHtml(formatDate(extra.at))}</td></tr>${rows(extra.lines, lineNumber)}`;
      lineNumber += extra.lines.length;
      return html;
    })
    .join('');

  const payLines = [
    ...invoice.advances.map((advance) => `অগ্রিম ${escapeHtml(money(advance.amount))} · ${escapeHtml(methodLabel(advance.method))}, ${escapeHtml(formatDate(advance.at))}`),
    invoice.paidAtCompletion > 0 ? `কাজ শেষে ${escapeHtml(money(invoice.paidAtCompletion))}${invoice.paymentMode ? ` · ${escapeHtml(methodLabel(invoice.paymentMode))}` : ''}` : '',
    invoice.tip > 0 ? `টিপ ${escapeHtml(money(invoice.tip))} (বিলের বাইরে)` : '',
  ].filter(Boolean);
  const paidTotal = Math.max(0, invoice.grandTotal - invoice.due);

  const fact = (label: string, value: string) => `<div><div class="label">${escapeHtml(label)}</div><div class="fact-value">${escapeHtml(value)}</div></div>`;

  return `<!doctype html>
<html lang="bn">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<title>${escapeHtml(invoice.code)} - Invoice</title>
${MEMO_FONT}
<style>${MEMO_STYLE}${INVOICE_STYLE}</style>
</head>
<body>
  <div class="actions"><button type="button" onclick="window.print()">Download PDF / Print</button></div>
  <div class="page inv">
    <header class="inv-top">
      <div class="seller">
        ${photo ? `<img class="seller-photo" src="${escapeHtml(photo)}" alt="" />` : `<div class="seller-initial">${escapeHtml(invoice.provider.name.charAt(0).toUpperCase())}</div>`}
        <div>
          <div class="seller-name">${escapeHtml(invoice.provider.name)}</div>
          <div>Service provider</div>
          ${invoice.provider.phone ? `<div>${escapeHtml(invoice.provider.phone)}</div>` : ''}
        </div>
      </div>
      <div class="inv-title-box">
        <h1 class="inv-heading">Invoice</h1>
        <div class="inv-number">${escapeHtml(invoice.code)}</div>
      </div>
    </header>

    <section class="facts">
      ${fact('Invoice date', formatDate(invoice.generatedAt))}
      ${fact('Completed', invoice.completedAt ? formatDate(invoice.completedAt) : '—')}
      ${fact('Order', invoice.code)}
      ${fact('Amount', money(invoice.grandTotal))}
    </section>

    <section class="parties">
      <div>
        <div class="label">Billed to</div>
        <div class="party-name">${escapeHtml(invoice.customer.name)}</div>
        ${invoice.customer.phone ? `<div class="party-line">${escapeHtml(invoice.customer.phone)}</div>` : ''}
        ${invoice.customer.address ? `<div class="party-line">${escapeHtml(invoice.customer.address)}</div>` : ''}
      </div>
      <div>
        <div class="label">Service</div>
        <div class="party-name">${escapeHtml(invoice.serviceName || 'Service')}</div>
        ${invoice.technicianName ? `<div class="party-line">Technician: ${escapeHtml(invoice.technicianName)}</div>` : ''}
      </div>
    </section>

    <table>
      <thead>
        <tr><th class="num">#</th><th>বিবরণ</th><th class="right">পরিমাণ</th><th class="right">দর</th><th class="right">মোট</th></tr>
      </thead>
      <tbody>${rows(invoice.baseLines, 1)}${extraRows}</tbody>
    </table>

    <section class="bottom">
      <div class="stamp-area">
        ${invoice.due > 0 ? '<span class="stamp due">DUE</span>' : '<span class="stamp paid">PAID</span>'}
        ${payLines.length > 0 ? `<div class="pay-lines">${payLines.map((line) => `<div>${line}</div>`).join('')}</div>` : ''}
      </div>
      <div class="sums">
        <div><span class="muted">মূল কাজ</span><span>${escapeHtml(money(invoice.baseTotal))}</span></div>
        ${invoice.extras.length > 0 ? `<div><span class="muted">অতিরিক্ত খরচ</span><span>${escapeHtml(money(invoice.extrasTotal))}</span></div>` : ''}
        ${invoice.adjustment !== 0 ? `<div><span class="muted">সমন্বয় (দাম পরিবর্তন / ছাড়)</span><span>${invoice.adjustment < 0 ? '−' : '+'}${escapeHtml(money(Math.abs(invoice.adjustment)))}</span></div>` : ''}
        <div class="total"><span>Total</span><span>${escapeHtml(money(invoice.grandTotal))}</span></div>
        <div><span class="muted">পরিশোধ হয়েছে</span><span>${escapeHtml(money(paidTotal))}</span></div>
        <div class="balance"><span>বাকি</span><span>${escapeHtml(money(invoice.due))}</span></div>
      </div>
    </section>

    <footer class="inv-foot">
      <div>
        <div class="thanks">সেবা নেওয়ার জন্য ধন্যবাদ।</div>
        <div class="fine">This invoice is issued by the service provider above. ${BRAND_NAME} is the platform that connected the customer and the provider.</div>
      </div>
      <div class="signature">
        <div class="powered">Powered by:</div>
        <div class="full-logo">${logo ? `<img src="${escapeHtml(logo)}" alt="" />` : ''}<span>${BRAND_NAME}</span></div>
        <div class="sign-rule"></div>
        <div class="sign-caption">${escapeHtml(BRAND_TAGLINE)}</div>
      </div>
    </footer>
  </div>
${MEMO_PRINT_SCRIPT}
</body>
</html>`;
}

/** Opens the invoice in a new tab with the print dialog ("Save as PDF"). False when the tab was blocked. */
export function openInvoicePdf(invoice: InvoiceMemo, company: CompanyProfile | null | undefined): boolean {
  return openMemoTab(invoiceMemoHtml(invoice, company));
}
