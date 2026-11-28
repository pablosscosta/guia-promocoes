import { Link } from "react-router";

import type { Promotion } from "../api/types";
import { messages } from "../i18n/messages";
import { useRegion } from "../region/context";
import { ImagePlaceholder } from "./ImagePlaceholder";
import { PromotionSchedule } from "./PromotionSchedule";

interface PromotionCardProps {
  promotion: Promotion;
  /** Hidden on the establishment's own page, where it would repeat the heading. */
  showEstablishment?: boolean;
}

export function PromotionCard({ promotion, showEstablishment = true }: PromotionCardProps) {
  const { format } = useRegion();
  const { establishment } = promotion;

  return (
    <article className="flex h-full flex-col overflow-hidden rounded-xl border border-line bg-white shadow-sm">
      <ImagePlaceholder label={messages.images.product} />
      <div className="flex flex-1 flex-col p-5">
        <h3 className="text-lg font-semibold">{promotion.title}</h3>
        {showEstablishment && (
          <p className="mt-1 text-sm text-muted">
            <Link
              to={`/estabelecimentos/${establishment.slug}`}
              className="inline-flex min-h-11 items-center font-medium text-brand-700 hover:underline"
            >
              {establishment.name}
            </Link>{" "}
            · {establishment.neighborhood}
          </p>
        )}
        {promotion.description !== "" && (
          <p className="mt-3 text-sm text-ink/80">{promotion.description}</p>
        )}
        <div className="mt-auto pt-4">
          {promotion.promo_price !== null && (
            <p className="flex items-baseline gap-2">
              {promotion.regular_price !== null && (
                <span className="text-sm text-muted line-through">
                  <span className="sr-only">{messages.promotions.from} </span>
                  {format.price(promotion.regular_price)}
                </span>
              )}
              <span className="text-2xl font-bold text-brand-700">
                <span className="sr-only">{messages.promotions.for} </span>
                {format.price(promotion.promo_price)}
              </span>
            </p>
          )}
          <PromotionSchedule promotion={promotion} />
        </div>
      </div>
    </article>
  );
}
