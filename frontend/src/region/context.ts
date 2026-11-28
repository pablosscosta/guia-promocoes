import { createContext, use } from "react";

import type { RegionSettings } from "../api/types";
import type { Formatters } from "./format";

export interface RegionContextValue {
  region: RegionSettings;
  format: Formatters;
  /** Name shown in the header and browser tab, e.g. "Guia de Promoções - Santarém". */
  siteTitle: string;
}

export const RegionContext = createContext<RegionContextValue | null>(null);

export function useRegion(): RegionContextValue {
  const value = use(RegionContext);
  if (value === null) {
    throw new Error("useRegion must be used inside <RegionProvider>.");
  }
  return value;
}
