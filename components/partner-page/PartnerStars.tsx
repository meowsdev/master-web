/** Five stars with as many filled as the rating, the one place the public page draws them. */
export function PartnerStars({ rating, label }: { rating: number; label: string }) {
  const filled = Math.round(rating);
  return (
    <p className="text-[14px] font-semibold text-[#f5a524]" aria-label={label}>
      {'★'.repeat(filled)}
      <span className="text-faint">{'★'.repeat(Math.max(0, 5 - filled))}</span>
    </p>
  );
}
