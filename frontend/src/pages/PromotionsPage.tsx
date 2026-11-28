import { usePromotions } from "../api/queries";
import { FilterBar } from "../components/FilterBar";
import { PageTitle } from "../components/PageTitle";
import { Pagination } from "../components/Pagination";
import { PromotionCard } from "../components/PromotionCard";
import { EmptyState, ErrorState, LoadingState } from "../components/States";
import { messages } from "../i18n/messages";
import { useListParams } from "../lib/searchParams";
import { whenFilters } from "../lib/when";
import { useRegion } from "../region/context";

export function PromotionsPage() {
  const { region } = useRegion();
  const { params, setFilters, setPage } = useListParams();
  const promotions = usePromotions({
    search: params.search,
    category: params.category,
    neighborhood: params.neighborhood,
    ...whenFilters(params.when, region.time_zone),
    page: params.page,
  });

  return (
    <>
      <PageTitle title={messages.promotions.title} />
      <h1 className="mb-6 text-3xl font-bold">{messages.promotions.title}</h1>
      <FilterBar
        params={params}
        onChange={setFilters}
        searchLabel={messages.filters.searchPromotions}
        showWhen
      />
      {promotions.isPending ? (
        <LoadingState />
      ) : promotions.isError ? (
        <ErrorState onRetry={() => void promotions.refetch()} />
      ) : promotions.data.results.length === 0 ? (
        <EmptyState>{messages.promotions.empty}</EmptyState>
      ) : (
        <>
          <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {promotions.data.results.map((promotion) => (
              <li key={promotion.id}>
                <PromotionCard promotion={promotion} />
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
    </>
  );
}
