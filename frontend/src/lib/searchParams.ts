import { useSearchParams } from "react-router";

import { whenFromSearch, writeWhen, type When } from "./when";

export interface ListParams {
  search: string | undefined;
  category: string | undefined;
  neighborhood: string | undefined;
  when: When;
  page: number;
}

/**
 * Filters live in the URL, so a filtered list can be shared, bookmarked and kept on reload.
 * Changing any filter goes back to the first page.
 */
export function useListParams() {
  const [searchParams, setSearchParams] = useSearchParams();

  const params: ListParams = {
    search: valueOrUndefined(searchParams.get("busca")),
    category: valueOrUndefined(searchParams.get("categoria")),
    neighborhood: valueOrUndefined(searchParams.get("bairro")),
    when: whenFromSearch(searchParams),
    page: parsePage(searchParams.get("pagina")),
  };

  const setFilters = (filters: Omit<ListParams, "page">) => {
    const next = new URLSearchParams();
    setIfPresent(next, "busca", filters.search);
    setIfPresent(next, "categoria", filters.category);
    setIfPresent(next, "bairro", filters.neighborhood);
    writeWhen(next, filters.when);
    setSearchParams(next);
  };

  const setPage = (page: number) => {
    const next = new URLSearchParams(searchParams);
    next.set("pagina", String(page));
    setSearchParams(next);
  };

  return { params, setFilters, setPage };
}

function valueOrUndefined(value: string | null): string | undefined {
  return value === null || value.trim() === "" ? undefined : value;
}

function setIfPresent(params: URLSearchParams, key: string, value: string | undefined) {
  if (value !== undefined && value.trim() !== "") {
    params.set(key, value.trim());
  }
}

function parsePage(value: string | null): number {
  const page = Number(value);
  return Number.isInteger(page) && page > 0 ? page : 1;
}
