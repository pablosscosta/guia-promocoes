/**
 * Whole-number discount of a promotion, e.g. 21 for 19,00 → 15,00. Null when there is nothing
 * worth showing: a missing price, no real reduction, or a cut that rounds down to 0%.
 */
export function discountPercent(regular: string | null, promo: string | null): number | null {
  if (regular === null || promo === null) {
    return null;
  }
  const regularValue = Number(regular);
  const promoValue = Number(promo);
  if (!(regularValue > 0) || !(promoValue < regularValue)) {
    return null;
  }
  const percent = Math.round((1 - promoValue / regularValue) * 100);
  return percent >= 1 ? percent : null;
}
