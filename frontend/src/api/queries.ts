import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { api, type EstablishmentFilters, type PromotionFilters } from "./endpoints";
import type { EstablishmentInput, PromotionInput } from "./types";

const STATIC_DATA_MS = 5 * 60 * 1000;

export const queryKeys = {
  region: ["region"] as const,
  categories: ["categories"] as const,
  neighborhoods: ["neighborhoods"] as const,
  promotions: (filters: PromotionFilters) => ["promotions", filters] as const,
  establishments: (filters: EstablishmentFilters) => ["establishments", filters] as const,
  establishment: (slug: string) => ["establishment", slug] as const,
  me: ["me"] as const,
  merchant: ["merchant"] as const,
  merchantEstablishment: ["merchant", "establishment"] as const,
  merchantPromotions: (page: number) => ["merchant", "promotions", page] as const,
  merchantPromotion: (id: number) => ["merchant", "promotion", id] as const,
};

export function useCategories() {
  return useQuery({
    queryKey: queryKeys.categories,
    queryFn: api.categories,
    staleTime: STATIC_DATA_MS,
  });
}

export function useNeighborhoods() {
  return useQuery({
    queryKey: queryKeys.neighborhoods,
    queryFn: api.neighborhoods,
    staleTime: STATIC_DATA_MS,
  });
}

export function usePromotions(filters: PromotionFilters) {
  return useQuery({
    queryKey: queryKeys.promotions(filters),
    queryFn: () => api.promotions(filters),
    placeholderData: keepPreviousData,
  });
}

export function useEstablishments(filters: EstablishmentFilters) {
  return useQuery({
    queryKey: queryKeys.establishments(filters),
    queryFn: () => api.establishments(filters),
    placeholderData: keepPreviousData,
  });
}

export function useEstablishment(slug: string) {
  return useQuery({
    queryKey: queryKeys.establishment(slug),
    queryFn: () => api.establishment(slug),
  });
}

export function useMyEstablishment() {
  return useQuery({
    queryKey: queryKeys.merchantEstablishment,
    queryFn: api.merchant.establishment,
  });
}

export function useMyPromotions(page: number) {
  return useQuery({
    queryKey: queryKeys.merchantPromotions(page),
    queryFn: () => api.merchant.promotions(page),
    placeholderData: keepPreviousData,
  });
}

export function useMyPromotion(id: number) {
  return useQuery({
    queryKey: queryKeys.merchantPromotion(id),
    queryFn: () => api.merchant.promotion(id),
  });
}

/** After a merchant edit, both the panel and the public lists may be stale. */
function useInvalidateCatalog() {
  const queryClient = useQueryClient();
  return () =>
    Promise.all([
      queryClient.invalidateQueries({ queryKey: queryKeys.merchant }),
      queryClient.invalidateQueries({ queryKey: ["promotions"] }),
      queryClient.invalidateQueries({ queryKey: ["establishments"] }),
      queryClient.invalidateQueries({ queryKey: ["establishment"] }),
    ]);
}

export function useUpdateEstablishment() {
  const invalidate = useInvalidateCatalog();
  return useMutation({
    mutationFn: (input: EstablishmentInput) => api.merchant.updateEstablishment(input),
    onSuccess: invalidate,
  });
}

export function useSavePromotion(id?: number) {
  const invalidate = useInvalidateCatalog();
  return useMutation({
    mutationFn: (input: PromotionInput) =>
      id === undefined
        ? api.merchant.createPromotion(input)
        : api.merchant.updatePromotion(id, input),
    onSuccess: invalidate,
  });
}

export function useTogglePromotion() {
  const invalidate = useInvalidateCatalog();
  return useMutation({
    mutationFn: ({ id, isActive }: { id: number; isActive: boolean }) =>
      api.merchant.updatePromotion(id, { is_active: isActive }),
    onSuccess: invalidate,
  });
}

export function useDeletePromotion() {
  const invalidate = useInvalidateCatalog();
  return useMutation({
    mutationFn: (id: number) => api.merchant.deletePromotion(id),
    onSuccess: invalidate,
  });
}
