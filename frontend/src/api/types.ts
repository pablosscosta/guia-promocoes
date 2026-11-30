/** Shapes returned by the backend API (kept in its snake_case to avoid a mapping layer). */

export interface RegionSettings {
  site_name: string;
  region_name: string;
  locale: string;
  currency: string;
  time_zone: string;
  demo_notice: string;
  /** Fallback point for establishments without coordinates; null when not configured. */
  map_center: { latitude: number; longitude: number } | null;
  /** Public demo account shown on the login page; null outside demonstration instances. */
  demo_login: { username: string; password: string } | null;
}

export interface Category {
  id: number;
  name: string;
  slug: string;
}

export type Neighborhood = Category;

export interface Establishment {
  id: number;
  slug: string;
  name: string;
  description: string;
  address: string;
  neighborhood: Neighborhood;
  categories: Category[];
  phone: string;
  whatsapp: string;
  instagram: string;
  latitude: string | null;
  longitude: string | null;
}

export interface EstablishmentSummary {
  slug: string;
  name: string;
  neighborhood: string;
}

interface PromotionFields {
  id: number;
  title: string;
  description: string;
  /** Decimal as string, e.g. "19.90", to keep precision. */
  regular_price: string | null;
  promo_price: string | null;
  /** ISO dates (YYYY-MM-DD). */
  starts_on: string;
  ends_on: string | null;
  /** 0 = Monday ... 6 = Sunday. */
  weekdays: number[];
}

export interface Promotion extends PromotionFields {
  establishment: EstablishmentSummary;
}

export interface MerchantPromotion extends PromotionFields {
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface Page<T> {
  count: number;
  /** Page actually served: an out-of-range request gets the nearest valid page. */
  page: number;
  total_pages: number;
  next: string | null;
  previous: string | null;
  results: T[];
}

export interface Me {
  id: number;
  username: string;
  email: string;
  establishment: EstablishmentSummary | null;
}

export interface TokenPair {
  access: string;
  refresh: string;
}

export interface RegisterResponse extends TokenPair {
  user: Me;
}

export interface EstablishmentInput {
  name: string;
  description: string;
  address: string;
  neighborhood: number | null;
  categories: number[];
  phone: string;
  whatsapp: string;
  instagram: string;
}

export interface RegistrationInput {
  username: string;
  email: string;
  password: string;
  establishment: EstablishmentInput;
}

export interface PromotionInput {
  title: string;
  description: string;
  regular_price: string | null;
  promo_price: string | null;
  starts_on: string;
  ends_on: string | null;
  weekdays: number[];
  is_active: boolean;
}
