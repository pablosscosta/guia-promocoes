import { fireEvent, screen, waitFor, within } from "@testing-library/react";
import { http, HttpResponse } from "msw";
import { describe, expect, it } from "vitest";

import { addDays } from "../lib/when";
import { todayIn } from "../region/format";
import * as fixtures from "../test/fixtures";
import { renderApp } from "../test/render";
import { server, url } from "../test/server";

function recordPromotionQueries() {
  const queries: URLSearchParams[] = [];
  server.use(
    http.get(url("/promotions/"), ({ request }) => {
      queries.push(new URL(request.url).searchParams);
      return HttpResponse.json(fixtures.page([fixtures.promotion]));
    }),
  );
  return queries;
}

describe("when filter", () => {
  it("filters by weekday", async () => {
    const queries = recordPromotionQueries();
    const { user, router } = renderApp("/promocoes");

    await user.selectOptions(await screen.findByRole("combobox", { name: "Quando" }), "Sábado");

    await waitFor(() => {
      expect(queries.at(-1)?.get("weekday")).toBe("5");
    });
    expect(router.state.location.search).toBe("?dia=5");
  });

  it("filters by a specific date", async () => {
    const queries = recordPromotionQueries();
    const { user, router } = renderApp("/promocoes");
    const nextWeek = addDays(todayIn(fixtures.region.time_zone), 7);

    await user.selectOptions(
      await screen.findByRole("combobox", { name: "Quando" }),
      "Escolher data…",
    );
    fireEvent.change(screen.getByLabelText("Data"), { target: { value: nextWeek } });

    await waitFor(() => {
      expect(queries.at(-1)?.get("on")).toBe(nextWeek);
    });
    expect(router.state.location.search).toBe(`?data=${nextWeek}`);
  });

  it("has one-tap shortcuts for today and tomorrow", async () => {
    const queries = recordPromotionQueries();
    const { user } = renderApp("/promocoes");
    const tomorrow = addDays(todayIn(fixtures.region.time_zone), 1);
    const shortcuts = await screen.findByRole("group", { name: "Atalhos de data" });

    await user.click(within(shortcuts).getByRole("button", { name: "Amanhã" }));

    await waitFor(() => {
      expect(queries.at(-1)?.get("on")).toBe(tomorrow);
    });
    // The form remounts when the URL changes: look the button up again.
    const tomorrowButton = screen.getByRole("button", { name: "Amanhã" });
    expect(tomorrowButton).toHaveAttribute("aria-pressed", "true");

    await user.click(tomorrowButton);

    await waitFor(() => {
      expect(queries.at(-1)?.get("on")).toBeNull();
    });
  });
});

describe("filter panel", () => {
  it("shows how many filters are active and opens on demand", async () => {
    const { user } = renderApp("/promocoes?categoria=bares&bairro=orla");

    const toggle = await screen.findByRole("button", { name: "Filtros (2)" });
    expect(toggle).toHaveAttribute("aria-expanded", "false");

    await user.click(toggle);

    expect(screen.getByRole("button", { name: "Filtros (2)" })).toHaveAttribute(
      "aria-expanded",
      "true",
    );
  });

  it("clears every filter at once", async () => {
    const { user, router } = renderApp("/promocoes?categoria=bares&dia=5&busca=chope");

    await user.click(await screen.findByRole("button", { name: "Limpar filtros" }));

    expect(router.state.location.search).toBe("");
    expect(screen.queryByRole("button", { name: "Limpar filtros" })).not.toBeInTheDocument();
  });
});

describe("mobile menu", () => {
  it("opens with the Menu button and closes after choosing a page", async () => {
    const { user, router } = renderApp("/");
    const menu = await screen.findByRole("button", { name: "Menu" });
    expect(menu).toHaveAttribute("aria-expanded", "false");

    await user.click(menu);
    expect(menu).toHaveAttribute("aria-expanded", "true");

    const nav = screen.getByRole("navigation", { name: "Navegação principal" });
    await user.click(within(nav).getByRole("link", { name: "Estabelecimentos" }));

    expect(router.state.location.pathname).toBe("/estabelecimentos");
    expect(screen.getByRole("button", { name: "Menu" })).toHaveAttribute("aria-expanded", "false");
  });
});
