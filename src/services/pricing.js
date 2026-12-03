/** Server-side price calculation – never trust prices sent from the browser. */
export function quoteStandard(pkg, setting, extraImages, settings) {
  const base = setting === 'outdoor' ? pkg.outdoorPrice : pkg.studioPrice;
  const extras = Math.max(0, Number(extraImages) || 0) * settings.pricing.extraImagePrice;
  return withDeposit({ base, extras, adjustments: 0 }, settings);
}

export function withDeposit({ base = 0, extras = 0, adjustments = 0 }, settings, depositPercent) {
  const pct = depositPercent ?? settings.pricing.depositPercent;
  const total = Math.max(0, base + extras + adjustments);
  const deposit = Math.round((total * pct) / 100);
  return { base, extras, adjustments, total, depositPercent: pct, deposit, balance: total - deposit, currency: 'NGN' };
}
