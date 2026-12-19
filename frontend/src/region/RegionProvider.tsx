import { useQuery } from "@tanstack/react-query";
import { useEffect, useMemo, type ReactNode } from "react";

import { api } from "../api/endpoints";
import { queryKeys } from "../api/queries";
import { LoadingState } from "../components/States";
import { UnavailableScreen } from "../components/UnavailableScreen";
import { messages } from "../i18n/messages";
import { RegionContext } from "./context";
import { createFormatters } from "./format";

/** Loads the deployment's region settings before rendering: every page formats with them. */
export function RegionProvider({ children }: { children: ReactNode }) {
  const query = useQuery({ queryKey: queryKeys.region, queryFn: api.region, staleTime: Infinity });
  const region = query.data;

  const value = useMemo(
    () =>
      region === undefined
        ? null
        : {
            region,
            format: createFormatters(region),
            siteTitle: messages.site.title(region.site_name, region.region_name),
          },
    [region],
  );

  useEffect(() => {
    if (region !== undefined) {
      document.documentElement.lang = region.locale;
    }
  }, [region]);

  // While a retry runs, show the loading screen so the click on "Tentar de novo" visibly works.
  if (query.isError && !query.isFetching) {
    return <UnavailableScreen onRetry={() => void query.refetch()} />;
  }
  if (value === null) {
    // The first request of a visit: on a free host the API may be waking up.
    return <LoadingState slowHint={messages.common.wakingUp} />;
  }
  return <RegionContext value={value}>{children}</RegionContext>;
}
