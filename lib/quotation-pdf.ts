import type { CompanyProfile } from '@/services/company-profile.service';
import { QUOTE_ITEM_TYPE_LABEL } from '@/components/super-app/order-chat/QuoteItemsEditor';
import type { OrderQuote, OrderQuoteItem } from '@/types/catalog.types';
import type { Order } from '@/types/order.types';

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

function signatureBox(title: string, approval: QuotationApproval | null) {
  return `
    <div class="sign">
      <div class="sign-mark">${
        approval
          ? `<span class="approved">✔ Approved in app</span><span>${escapeHtml(approval.name || '')}</span><span class="muted">${escapeHtml(formatDate(approval.at))}</span>`
          : '<span class="muted">Not approved yet</span>'
      }</div>
      <div class="sign-line"></div>
      <div class="sign-title">${escapeHtml(title)}</div>
    </div>`;
}

export function quotationMemoHtml(quotation: QuotationMemo, company: CompanyProfile | null | undefined): string {
  const logo = safeImageUrl(company?.logoUrl);
  const needed = quotation.items.filter((item) => !item.isOptional);
  const optional = quotation.items.filter((item) => item.isOptional);

  const rows = (list: typeof quotation.items, startAt: number) =>
    list
      .map(
        (item, index) => `
        <tr>
          <td class="num">${startAt + index}</td>
          <td><div class="item-name">${escapeHtml(item.label)}</div>${item.purpose ? `<div class="muted small">${escapeHtml(item.purpose)}</div>` : ''}</td>
          <td>${escapeHtml(item.type ? QUOTE_ITEM_TYPE_LABEL[item.type] : '')}</td>
          <td class="right">${escapeHtml(item.quantity ?? 1)}</td>
          <td class="right">${escapeHtml(money(Number(item.unitPrice ?? item.amount)))}</td>
          <td class="right">${escapeHtml(money(Number(item.amount)))}</td>
        </tr>`,
      )
      .join('');

  const table = (list: typeof quotation.items, startAt: number) => `
    <table>
      <thead>
        <tr><th class="num">#</th><th>বিবরণ (কী ও কেন)</th><th>ধরন</th><th class="right">পরিমাণ</th><th class="right">দর</th><th class="right">মোট</th></tr>
      </thead>
      <tbody>${rows(list, startAt)}</tbody>
    </table>`;

  return `<!doctype html>
<html lang="bn">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<title>${escapeHtml(quotation.code)} - Quotation</title>
<style>
  @page { size: A4; margin: 14mm; }
  * { box-sizing: border-box; }
  body { margin: 0; background: #F7F5F3; color: #202939; font-family: "Inter", "Nirmala UI", "Noto Sans Bengali", "Hind Siliguri", system-ui, sans-serif; font-size: 13px; line-height: 1.45; }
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
  .actions button { height: 40px; padding: 0 16px; border-radius: 10px; border: 0; background: #38C792; color: #fff; font-size: 14px; font-weight: 600; cursor: pointer; }
  @media (max-width: 600px) { .page { padding: 18px; margin: 8px; } .meta, .signs { grid-template-columns: 1fr; } th, td { padding: 6px 4px; font-size: 11px; } }
  @media print { body { background: #fff; } .page { margin: 0; padding: 0; max-width: none; border-radius: 0; } .actions { display: none; } }
</style>
</head>
<body>
  <div class="actions"><button type="button" onclick="window.print()">Download PDF / Print</button></div>
  <div class="page">
    <div class="head">
      ${logo ? `<img class="logo" src="${escapeHtml(logo)}" alt="" />` : ''}
      <p class="company">${escapeHtml(company?.name || 'Support')}</p>
      ${company?.tagline ? `<div class="muted">${escapeHtml(company.tagline)}</div>` : ''}
      ${company?.bio ? `<div class="muted small">${escapeHtml(company.bio.length > 220 ? `${company.bio.slice(0, 220)}…` : company.bio)}</div>` : ''}
    </div>

    <div class="doc-title">
      <h1>QUOTATION</h1>
      <div class="muted">${escapeHtml(quotation.code)}</div>
    </div>

    <div class="meta">
      <div><b>Customer</b> ${escapeHtml(quotation.customerName || 'Customer')}</div>
      <div><b>Issue date</b> ${escapeHtml(formatDate(quotation.issuedAt))}</div>
      ${quotation.customerAddress ? `<div><b>Address</b> ${escapeHtml(quotation.customerAddress)}</div>` : ''}
      <div><b>Order</b> ${escapeHtml(quotation.code)}</div>
      ${quotation.serviceName ? `<div><b>Service</b> ${escapeHtml(quotation.serviceName)}</div>` : ''}
      ${quotation.providerName ? `<div><b>Provider</b> ${escapeHtml(quotation.providerName)}</div>` : ''}
    </div>

    <h2>যা লাগবে</h2>
    ${needed.length > 0 ? table(needed, 1) : '<p class="muted">—</p>'}
    ${optional.length > 0 ? `<h2>যা লাগতে পারে (প্রয়োজন হলে)</h2>${table(optional, needed.length + 1)}` : ''}

    <div class="totals">
      <div><span>যা লাগবে, মোট</span><span>${escapeHtml(money(quotation.totalAmount))}</span></div>
      ${optional.length > 0 ? `<div class="muted"><span>প্রয়োজন হলে, আরও</span><span>${escapeHtml(money(quotation.optionalAmount))}</span></div>` : ''}
      <div class="grand"><span>Total</span><span>${escapeHtml(money(quotation.totalAmount))}</span></div>
      ${optional.length > 0 ? `<div class="muted small"><span>সব লাগলে সর্বোচ্চ</span><span>${escapeHtml(money(quotation.totalAmount + quotation.optionalAmount))}</span></div>` : ''}
    </div>

    ${quotation.note ? `<div class="note">${escapeHtml(quotation.note)}</div>` : ''}

    <div class="signs">
      ${signatureBox('Provider approval', quotation.providerApproval)}
      ${signatureBox('Customer approval', quotation.customerApproval)}
    </div>

    <p class="foot">This quotation is an estimate. The final bill may differ if the work changes.</p>
  </div>
  <script>
    (function () {
      var images = Array.prototype.slice.call(document.images);
      var waitFor = images.map(function (img) {
        return img.complete ? Promise.resolve() : new Promise(function (done) { img.onload = img.onerror = done; });
      });
      Promise.all(waitFor).then(function () { setTimeout(function () { window.print(); }, 250); });
    })();
  </script>
</body>
</html>`;
}

/**
 * Opens the memo in a new tab, which brings up the print dialog ("Save as PDF"). Call it straight from a click so
 * the browser allows the tab. Returns false when the tab was blocked.
 */
export function openQuotationPdf(quotation: QuotationMemo, company: CompanyProfile | null | undefined): boolean {
  const blob = new Blob([quotationMemoHtml(quotation, company)], { type: 'text/html;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const tab = window.open(url, '_blank');
  // The tab reads the page right away; the address can go once it has had time to load.
  setTimeout(() => URL.revokeObjectURL(url), 60_000);
  return tab !== null;
}
