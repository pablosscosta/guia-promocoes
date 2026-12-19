import { render } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { createMemoryRouter, RouterProvider } from "react-router";

import { AppProviders } from "../AppProviders";
import { queryKeys } from "../api/queries";
import { tokens } from "../auth/tokens";
import { createQueryClient } from "../queryClient";
import { routes } from "../routes";

interface RenderAppOptions {
  /** Starts with a stored session, as a returning merchant would. */
  loggedIn?: boolean;
}

/** Renders the real app (same routes and providers) at a URL, against the MSW fake API. */
export function renderApp(path: string, { loggedIn = false }: RenderAppOptions = {}) {
  if (loggedIn) {
    tokens.save({ access: "access-token", refresh: "refresh-token" });
  }
  const router = createMemoryRouter(routes, { initialEntries: [path] });
  const client = createQueryClient();
  client.setDefaultOptions({ queries: { retry: false } });
  client.setQueryDefaults(queryKeys.region, { retry: false });

  const user = userEvent.setup();
  const view = render(
    <AppProviders client={client}>
      <RouterProvider router={router} />
    </AppProviders>,
  );
  return { user, router, ...view };
}
