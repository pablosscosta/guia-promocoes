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
      {/* Compact on phones, so the first promotion shows up without scrolling. */}
      <section className="rounded-2xl bg-brand-700 px-5 py-6 text-white md:px-12 md:py-12">
        <h1 className="text-2xl font-bold md:text-4xl">
          {messages.home.title(region.region_name)}
        </h1>
        <p className="mt-2 max-w-2xl text-sm text-brand-50 md:mt-3 md:text-base">
          {messages.home.subtitle}
        </p>
        <Link
          to="/promocoes"
          className="mt-4 inline-flex min-h-11 items-center rounded-md bg-white px-5 text-sm font-semibold text-brand-800 hover:bg-brand-50 md:mt-6"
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
          className="mt-5 inline-flex min-h-11 items-center rounded-md bg-accent-500 px-5 text-sm font-semibold text-ink hover:bg-accent-600"
        >
          {messages.nav.register}
        </Link>
      </section>
    </>
  );
}
