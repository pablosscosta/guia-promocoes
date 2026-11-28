import { type QueryClient, QueryClientProvider } from "@tanstack/react-query";
import type { ReactNode } from "react";

import { AuthProvider } from "./auth/AuthProvider";
import { RegionProvider } from "./region/RegionProvider";

export function AppProviders({ client, children }: { client: QueryClient; children: ReactNode }) {
  return (
    <QueryClientProvider client={client}>
      <RegionProvider>
        <AuthProvider>{children}</AuthProvider>
      </RegionProvider>
    </QueryClientProvider>
  );
}
