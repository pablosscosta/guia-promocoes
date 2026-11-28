import { request } from "./client";
import type {
  Category,
  Establishment,
  EstablishmentInput,
  Me,
  MerchantPromotion,
  Neighborhood,
  Page,
  Promotion,
  PromotionInput,
  RegionSettings,
  RegisterResponse,
  RegistrationInput,
  TokenPair,
} from "./types";

/** Filters map 1:1 to query parameters; undefined means "not filtered". */
export interface PromotionFilters {
  search?: string | undefined;
  category?: string | undefined;
  neighborhood?: string | undefined;
  establishment?: string | undefined;
  available_today?: boolean | undefined;
  /** Valid on this date (YYYY-MM-DD): period and weekday. */
  on?: string | undefined;
  /** Runs on this weekday (0 = Monday ... 6 = Sunday). */
  weekday?: number | undefined;
  page?: number | undefined;
}

export interface EstablishmentFilters {
  search?: string | undefined;
  category?: string | undefined;
  neighborhood?: string | undefined;
  page?: number | undefined;
}

export const api = {
  region: () => request<RegionSettings>("/config/"),
  categories: () => request<Category[]>("/categories/"),
  neighborhoods: () => request<Neighborhood[]>("/neighborhoods/"),
  promotions: (filters: PromotionFilters) =>
    request<Page<Promotion>>("/promotions/", { params: { ...filters } }),
  establishments: (filters: EstablishmentFilters) =>
    request<Page<Establishment>>("/establishments/", { params: { ...filters } }),
  establishment: (slug: string) =>
    request<Establishment>(`/establishments/${encodeURIComponent(slug)}/`),

  login: (username: string, password: string) =>
    request<TokenPair>("/auth/token/", { method: "POST", body: { username, password } }),
  register: (input: RegistrationInput) =>
    request<RegisterResponse>("/auth/register/", { method: "POST", body: input }),
  logout: (refresh: string) =>
    request<undefined>("/auth/logout/", { method: "POST", body: { refresh } }),
  me: () => request<Me>("/auth/me/", { auth: true }),

  merchant: {
    establishment: () => request<Establishment>("/merchant/establishment/", { auth: true }),
    updateEstablishment: (input: EstablishmentInput) =>
      request<Establishment>("/merchant/establishment/", {
        method: "PATCH",
        body: input,
        auth: true,
      }),
    promotions: (page: number) =>
      request<Page<MerchantPromotion>>("/merchant/promotions/", { params: { page }, auth: true }),
    promotion: (id: number) =>
      request<MerchantPromotion>(`/merchant/promotions/${id}/`, { auth: true }),
    createPromotion: (input: PromotionInput) =>
      request<MerchantPromotion>("/merchant/promotions/", {
        method: "POST",
        body: input,
        auth: true,
      }),
    updatePromotion: (id: number, input: Partial<PromotionInput>) =>
      request<MerchantPromotion>(`/merchant/promotions/${id}/`, {
        method: "PATCH",
        body: input,
        auth: true,
      }),
    deletePromotion: (id: number) =>
      request<undefined>(`/merchant/promotions/${id}/`, { method: "DELETE", auth: true }),
  },
};
