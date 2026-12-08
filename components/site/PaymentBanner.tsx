import Image from 'next/image';

/*
 * SSLCommerz's "Pay With … Verified By SSLCommerz" banner (owner, 2026-12-08), the artwork exactly as given
 * (public/payment; next/image serves it resized and as WebP / AVIF, so the files stay as they are):
 * - sslcommerz-pay-with.jpg: the compact block, for narrow places (the Support drawer, a phone).
 * - sslcommerz-pay-with-wide.webp: the long two-row strip (1200 × 141), for a public page's footer on a wider screen.
 * Neither is stretched past its own size, so the logos stay sharp.
 */
const ALT = 'Pay with cards, mobile banking and internet banking. Verified by SSLCommerz';

export function PaymentBanner({ isCompactOnly = false }: { isCompactOnly?: boolean }) {
  return (
    <div className="w-full">
      <Image
        src="/payment/sslcommerz-pay-with.jpg"
        alt={ALT}
        width={738}
        height={416}
        sizes="(min-width: 738px) 738px, 100vw"
        className={`mx-auto h-auto w-full max-w-[738px] ${isCompactOnly ? '' : 'md:hidden'}`}
      />
      {!isCompactOnly && (
        <Image
          src="/payment/sslcommerz-pay-with-wide.webp"
          alt={ALT}
          width={1200}
          height={141}
          sizes="(min-width: 1200px) 1200px, 100vw"
          className="mx-auto hidden h-auto w-full max-w-[1200px] md:block"
        />
      )}
    </div>
  );
}
