import { useEstablishments } from "../api/queries";
import { EstablishmentCard } from "../components/EstablishmentCard";
import { FilterBar } from "../components/FilterBar";
import { PageTitle } from "../components/PageTitle";
import { Pagination } from "../components/Pagination";
import { EmptyState, ErrorState, LoadingState } from "../components/States";
import { messages } from "../i18n/messages";
import { useListParams } from "../lib/searchParams";

export function EstablishmentsPage() {
  const { params, setFilters, setPage } = useListParams();
  const establishments = useEstablishments({
    search: params.search,
    category: params.category,
    neighborhood: params.neighborhood,
    page: params.page,
  });

  return (
    <>
      <PageTitle title={messages.establishments.title} />
      <h1 className="mb-6 text-3xl font-bold">{messages.establishments.title}</h1>
      <FilterBar
        params={params}
        onChange={setFilters}
        searchLabel={messages.filters.searchEstablishments}
      />
      {establishments.isPending ? (
        <LoadingState />
      ) : establishments.isError ? (
        <ErrorState onRetry={() => void establishments.refetch()} />
      ) : establishments.data.results.length === 0 ? (
        <EmptyState>{messages.establishments.empty}</EmptyState>
      ) : (
        <>
          <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {establishments.data.results.map((establishment) => (
              <li key={establishment.id}>
                <EstablishmentCard establishment={establishment} />
              </li>
            ))}
          </ul>
          <Pagination
            page={establishments.data.page}
            totalPages={establishments.data.total_pages}
            onChange={setPage}
          />
        </>
      )}
    </>
  );
}
