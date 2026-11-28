import { Link } from "react-router";

import { usePromotions } from "../api/queries";
import { PageTitle } from "../components/PageTitle";
import { PromotionCard } from "../components/PromotionCard";
import { EmptyState, ErrorState, LoadingState } from "../components/States";
import { messages } from "../i18n/messages";
import { useRegion } from "../region/context";

const HIGHLIGHTS = 6;

export function HomePage() {
  const { region } = useRegion();
  const today = usePromotions({ available_today: true });

  return (
    <>
      <PageTitle />
      <section className="rounded-2xl bg-brand-700 px-6 py-12 text-white md:px-12">
        <h1 className="text-3xl font-bold md:text-4xl">
          {messages.home.title(region.region_name)}
        </h1>
        <p className="mt-3 max-w-2xl text-brand-50">{messages.home.subtitle}</p>
        <Link
          to="/promocoes"
          className="mt-6 inline-block rounded-md bg-white px-5 py-2.5 text-sm font-semibold text-brand-800 hover:bg-brand-50"
        >
          {messages.home.seeAll}
        </Link>
      </section>

      <section aria-labelledby="today-title" className="mt-10">
        <h2 id="today-title" className="mb-4 text-2xl font-semibold">
          {messages.home.todayTitle}
        </h2>
        {today.isPending ? (
          <LoadingState />
        ) : today.isError ? (
          <ErrorState onRetry={() => void today.refetch()} />
        ) : today.data.results.length === 0 ? (
          <EmptyState>{messages.home.emptyToday}</EmptyState>
        ) : (
          <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {today.data.results.slice(0, HIGHLIGHTS).map((promotion) => (
              <li key={promotion.id}>
                <PromotionCard promotion={promotion} />
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="mt-12 rounded-2xl border border-line bg-white p-8 text-center">
        <h2 className="text-xl font-semibold">{messages.home.merchantTitle}</h2>
        <p className="mt-2 text-muted">{messages.home.merchantText}</p>
        <Link
          to="/cadastro"
          className="mt-5 inline-block rounded-md bg-accent-500 px-5 py-2.5 text-sm font-semibold text-ink hover:bg-accent-600"
        >
          {messages.nav.register}
        </Link>
      </section>
    </>
  );
}
