import type {
  Category,
  Establishment,
  Me,
  MerchantPromotion,
  Neighborhood,
  Page,
  Promotion,
  RegionSettings,
} from "../api/types";

export const region: RegionSettings = {
  site_name: "Promoções de Teste",
  region_name: "Cidade Teste",
  locale: "pt-BR",
  currency: "BRL",
  time_zone: "America/Sao_Paulo",
  demo_notice: "",
  map_center: null,
  demo_login: null,
};

export const categories: Category[] = [
  { id: 1, name: "Bares", slug: "bares" },
  { id: 2, name: "Cafés", slug: "cafes" },
];

export const neighborhoods: Neighborhood[] = [
  { id: 1, name: "Centro", slug: "centro" },
  { id: 2, name: "Orla", slug: "orla" },
];

export const establishment: Establishment = {
  id: 1,
  slug: "bar-da-orla",
  name: "Bar da Orla",
  description: "Música ao vivo.",
  address: "Av. Beira-Rio, s/n",
  neighborhood: { id: 2, name: "Orla", slug: "orla" },
  categories: [{ id: 1, name: "Bares", slug: "bares" }],
  phone: "",
  whatsapp: "",
  instagram: "bardaorla",
  latitude: null,
  longitude: null,
};

export const promotion: Promotion = {
  id: 10,
  title: "Happy hour",
  description: "Chope em dobro.",
  regular_price: "24.00",
  promo_price: "12.00",
  starts_on: "2026-01-01",
  ends_on: null,
  weekdays: [3, 4],
  establishment: { slug: "bar-da-orla", name: "Bar da Orla", neighborhood: "Orla" },
};

export const merchantPromotion: MerchantPromotion = {
  id: 10,
  title: "Happy hour",
  description: "Chope em dobro.",
  regular_price: "24.00",
  promo_price: "12.00",
  starts_on: "2026-01-01",
  ends_on: null,
  weekdays: [3, 4],
  is_active: true,
  created_at: "2026-01-01T12:00:00-03:00",
  updated_at: "2026-01-01T12:00:00-03:00",
};

export const me: Me = {
  id: 1,
  username: "bardaorla",
  email: "contato@bardaorla.example",
  establishment: { slug: "bar-da-orla", name: "Bar da Orla", neighborhood: "Orla" },
};

export function page<T>(results: T[]): Page<T> {
  return { count: results.length, page: 1, total_pages: 1, next: null, previous: null, results };
}
