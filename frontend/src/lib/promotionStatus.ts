import type { MerchantPromotion } from "../api/types";

export type PromotionStatus = "active" | "scheduled" | "inactive" | "ended";

/** How a promotion looks to the public today. Dates are ISO strings, so they compare in order. */
export function promotionStatus(
  promotion: Pick<MerchantPromotion, "is_active" | "starts_on" | "ends_on">,
  today: string,
): PromotionStatus {
  if (!promotion.is_active) return "inactive";
  if (promotion.ends_on !== null && promotion.ends_on < today) return "ended";
  if (promotion.starts_on > today) return "scheduled";
  return "active";
}
