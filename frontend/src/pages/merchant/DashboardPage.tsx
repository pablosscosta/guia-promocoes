import { useRef, useState } from "react";
import { Link } from "react-router";

import {
  useDeletePromotion,
  useMyEstablishment,
  useMyPromotions,
  useTogglePromotion,
} from "../../api/queries";
import type { MerchantPromotion } from "../../api/types";
import { FormError } from "../../components/Field";
import { PageTitle } from "../../components/PageTitle";
import { Pagination } from "../../components/Pagination";
import { PromotionSchedule } from "../../components/PromotionSchedule";
import { EmptyState, ErrorState, LoadingState } from "../../components/States";
import { messages } from "../../i18n/messages";
import { formErrorMessage } from "../../lib/errors";
import { promotionStatus, type PromotionStatus } from "../../lib/promotionStatus";
import { useRegion } from "../../region/context";
import { todayIn } from "../../region/format";

const text = messages.dashboard;

export function DashboardPage() {
  const [page, setPage] = useState(1);
  const establishment = useMyEstablishment();
  const promotions = useMyPromotions(page);

  return (
    <>
      <PageTitle title={text.title} />
      <h1 className="mb-6 text-3xl font-bold">{text.title}</h1>

      {establishment.data !== undefined && (
        <section className="mb-8 flex flex-wrap items-center justify-between gap-4 rounded-xl border border-line bg-white p-5">
          <div>
            <h2 className="text-xl font-semibold">{establishment.data.name}</h2>
            <p className="text-sm text-muted">
              {establishment.data.address} · {establishment.data.neighborhood.name}
            </p>
          </div>
          <div className="flex flex-wrap gap-3 text-sm font-medium">
            <Link to="/painel/estabelecimento" className="text-brand-700 hover:underline">
              {text.editEstablishment}
            </Link>
            <Link
              to={`/estabelecimentos/${establishment.data.slug}`}
              className="text-brand-700 hover:underline"
            >
              {text.viewPublicPage}
            </Link>
          </div>
        </section>
      )}

      <section aria-labelledby="my-promotions">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <h2 id="my-promotions" className="text-2xl font-semibold">
            {text.promotionsTitle}
          </h2>
          <Link
            to="/painel/promocoes/nova"
            className="inline-flex min-h-11 items-center rounded-md bg-brand-700 px-4 text-sm font-semibold text-white hover:bg-brand-800"
          >
            {text.newPromotion}
          </Link>
        </div>
        {promotions.isPending ? (
          <LoadingState />
        ) : promotions.isError ? (
          <ErrorState onRetry={() => void promotions.refetch()} />
        ) : promotions.data.results.length === 0 ? (
          <EmptyState>{text.empty}</EmptyState>
        ) : (
          <>
            <ul className="grid gap-3">
              {promotions.data.results.map((promotion) => (
                <li key={promotion.id}>
                  <PromotionRow promotion={promotion} />
                </li>
              ))}
            </ul>
            <Pagination
              page={promotions.data.page}
              totalPages={promotions.data.total_pages}
              onChange={setPage}
            />
          </>
        )}
      </section>
    </>
  );
}

const statusClass: Record<PromotionStatus, string> = {
  active: "bg-brand-100 text-brand-800",
  scheduled: "bg-accent-500/20 text-ink",
  inactive: "bg-line text-muted",
  ended: "bg-line text-muted",
};

function PromotionRow({ promotion }: { promotion: MerchantPromotion }) {
  const { region, format } = useRegion();
  const toggle = useTogglePromotion();
  const remove = useDeletePromotion();
  const status = promotionStatus(promotion, todayIn(region.time_zone));

  const [confirming, setConfirming] = useState(false);
  const removeButton = useRef<HTMLButtonElement>(null);
  const cancelRemoval = () => {
    setConfirming(false);
    // Give focus back to where the user was, instead of losing it to <body>.
    requestAnimationFrame(() => removeButton.current?.focus());
  };

  const actionClass =
    "inline-flex min-h-11 items-center rounded-md border border-line px-3 text-sm font-medium hover:bg-surface";

  return (
    <article className="rounded-xl border border-line bg-white p-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h3 className="font-semibold">
            {promotion.title}{" "}
            <span
              className={`ml-2 rounded-full px-2 py-0.5 text-xs font-medium ${statusClass[status]}`}
            >
              {text.status[status]}
            </span>
          </h3>
          {promotion.promo_price !== null && (
            <p className="text-sm text-brand-700">{format.price(promotion.promo_price)}</p>
          )}
          <PromotionSchedule promotion={promotion} />
        </div>
        <div className="flex flex-wrap gap-2">
          <Link to={`/painel/promocoes/${promotion.id}`} className={actionClass}>
            {text.edit}
          </Link>
          <button
            type="button"
            className={actionClass}
            disabled={toggle.isPending}
            onClick={() => {
              toggle.mutate({ id: promotion.id, isActive: !promotion.is_active });
            }}
          >
            {promotion.is_active ? text.deactivate : text.activate}
          </button>
          <button
            ref={removeButton}
            type="button"
            className={`${actionClass} text-danger`}
            disabled={confirming}
            onClick={() => {
              setConfirming(true);
            }}
          >
            {text.remove}
          </button>
        </div>
      </div>
      {confirming && (
        <div
          role="group"
          aria-label={text.confirmRemoveLabel(promotion.title)}
          className="mt-3 flex flex-wrap items-center gap-3 rounded-md bg-danger-soft p-3"
        >
          <p className="text-sm text-danger">{text.confirmRemoveQuestion}</p>
          <button
            type="button"
            className="min-h-11 rounded-md bg-danger px-3 text-sm font-semibold text-white disabled:opacity-60"
            disabled={remove.isPending}
            onClick={() => {
              remove.mutate(promotion.id);
            }}
          >
            {text.confirmRemove}
          </button>
          <button
            type="button"
            // The safe choice gets the focus: Enter right after "Excluir" does not delete.
            autoFocus
            className={actionClass}
            onClick={cancelRemoval}
          >
            {messages.common.cancel}
          </button>
        </div>
      )}
      <div className="mt-2">
        <FormError message={formErrorMessage(toggle.error ?? remove.error)} />
      </div>
    </article>
  );
}
