import { useParams } from "react-router";

import { useEstablishment, usePromotions } from "../api/queries";
import type { Establishment } from "../api/types";
import { EstablishmentMap } from "../components/EstablishmentMap";
import { ImagePlaceholder } from "../components/ImagePlaceholder";
import { PageTitle } from "../components/PageTitle";
import { PromotionCard } from "../components/PromotionCard";
import { EmptyState, ErrorState, LoadingState } from "../components/States";
import { messages } from "../i18n/messages";
import { isNotFound } from "../lib/errors";

const text = messages.establishments;

export function EstablishmentPage() {
  const { slug = "" } = useParams();
  const establishment = useEstablishment(slug);

  if (establishment.isPending) {
    return <LoadingState />;
  }
  if (establishment.isError) {
    return isNotFound(establishment.error) ? (
      <EmptyState>{text.notFound}</EmptyState>
    ) : (
      <ErrorState onRetry={() => void establishment.refetch()} />
    );
  }
  return <EstablishmentDetails establishment={establishment.data} />;
}

function EstablishmentDetails({ establishment }: { establishment: Establishment }) {
  const promotions = usePromotions({ establishment: establishment.slug });

  return (
    <>
      <PageTitle title={establishment.name} />
      <header className="overflow-hidden rounded-2xl border border-line bg-white">
        <ImagePlaceholder label={messages.images.establishment} className="md:aspect-[21/9]" />
        <div className="p-6">
          <h1 className="text-2xl font-bold md:text-3xl">{establishment.name}</h1>
          <p className="mt-1 text-muted">
            {establishment.address} · {establishment.neighborhood.name}
          </p>
          {establishment.description !== "" && <p className="mt-4">{establishment.description}</p>}
          <ul className="mt-4 flex flex-wrap gap-2">
            {establishment.categories.map((category) => (
              <li
                key={category.id}
                className="rounded-full bg-brand-50 px-3 py-1 text-xs font-medium text-brand-800"
              >
                {category.name}
              </li>
            ))}
          </ul>
          <Contacts establishment={establishment} />
        </div>
      </header>

      <section aria-labelledby="promotions-title" className="mt-8">
        <h2 id="promotions-title" className="mb-4 text-2xl font-semibold">
          {text.promotionsTitle}
        </h2>
        {promotions.isPending ? (
          <LoadingState />
        ) : promotions.isError ? (
          <ErrorState onRetry={() => void promotions.refetch()} />
        ) : promotions.data.results.length === 0 ? (
          <EmptyState>{text.noPromotions}</EmptyState>
        ) : (
          <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {promotions.data.results.map((promotion) => (
              <li key={promotion.id}>
                <PromotionCard promotion={promotion} showEstablishment={false} />
              </li>
            ))}
          </ul>
        )}
      </section>

      <EstablishmentMap establishment={establishment} />
    </>
  );
}

function Contacts({ establishment }: { establishment: Establishment }) {
  const { phone, whatsapp, instagram } = establishment;
  if (phone === "" && whatsapp === "" && instagram === "") {
    return null;
  }
  const linkClass = "font-medium text-brand-700 hover:underline";
  return (
    <ul className="mt-4 flex flex-wrap gap-x-6 gap-y-2 text-sm">
      {phone !== "" && (
        <li>
          {text.phone}:{" "}
          <a href={`tel:${phone}`} className={linkClass}>
            {phone}
          </a>
        </li>
      )}
      {whatsapp !== "" && (
        <li>
          <a
            href={`https://wa.me/${whatsapp.replace(/\D/g, "")}`}
            className={linkClass}
            target="_blank"
            rel="noreferrer"
          >
            {text.whatsapp}
          </a>
        </li>
      )}
      {instagram !== "" && (
        <li>
          <a
            href={`https://instagram.com/${encodeURIComponent(instagram)}`}
            className={linkClass}
            target="_blank"
            rel="noreferrer"
          >
            {text.instagram}
          </a>
        </li>
      )}
    </ul>
  );
}
