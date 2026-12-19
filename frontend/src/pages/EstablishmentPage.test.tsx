import { screen } from "@testing-library/react";
import { http, HttpResponse } from "msw";
import { describe, expect, it } from "vitest";

import * as fixtures from "../test/fixtures";
import { renderApp } from "../test/render";
import { server, url } from "../test/server";

describe("EstablishmentPage", () => {
  it("shows the establishment with its own promotions", async () => {
    let establishmentFilter: string | null = null;
    server.use(
      http.get(url("/promotions/"), ({ request }) => {
        establishmentFilter = new URL(request.url).searchParams.get("establishment");
        return HttpResponse.json(fixtures.page([fixtures.promotion]));
      }),
    );

    renderApp("/estabelecimentos/bar-da-orla");

    expect(
      await screen.findByRole("heading", { level: 1, name: "Bar da Orla" }),
    ).toBeInTheDocument();
    expect(await screen.findByRole("heading", { name: "Happy hour" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Instagram" })).toHaveAttribute(
      "href",
      "https://instagram.com/bardaorla",
    );
    expect(establishmentFilter).toBe("bar-da-orla");
  });

  it("opens with a low brand band instead of an empty photo frame", async () => {
    renderApp("/estabelecimentos/bar-da-orla");

    const title = await screen.findByRole("heading", { level: 1, name: "Bar da Orla" });
    const header = title.closest("header");

    expect(header?.firstElementChild).toHaveAttribute("aria-hidden", "true");
    expect(header?.firstElementChild?.textContent).toBe("");
    expect(screen.queryByText(/Imagem do estabelecimento/)).not.toBeInTheDocument();
  });

  it("tells when the establishment does not exist", async () => {
    renderApp("/estabelecimentos/nao-existe");

    expect(await screen.findByText("Estabelecimento não encontrado.")).toBeInTheDocument();
  });
});

describe("establishment map", () => {
  function useRegionWithCenter() {
    server.use(
      http.get(url("/config/"), () =>
        HttpResponse.json({
          ...fixtures.region,
          map_center: { latitude: -2.4431, longitude: -54.7083 },
        }),
      ),
    );
  }

  it("is not shown without coordinates or a region center", async () => {
    renderApp("/estabelecimentos/bar-da-orla");

    await screen.findByRole("heading", { level: 1, name: "Bar da Orla" });

    expect(screen.queryByRole("heading", { name: "Localização" })).not.toBeInTheDocument();
  });

  it("falls back to the region center and says the location is illustrative", async () => {
    useRegionWithCenter();

    renderApp("/estabelecimentos/bar-da-orla");

    const map = await screen.findByTitle("Mapa da localização de Bar da Orla");
    expect(map.getAttribute("src")).toContain("marker=-2.443100,-54.708300");
    expect(screen.getByText(/Localização ilustrativa/)).toHaveTextContent("Cidade Teste");
    expect(screen.getByRole("link", { name: "Ver mapa maior" })).toHaveAttribute(
      "target",
      "_blank",
    );
  });

  it("uses the establishment's own coordinates without the notice", async () => {
    useRegionWithCenter();
    server.use(
      http.get(url("/establishments/:slug/"), () =>
        HttpResponse.json({
          ...fixtures.establishment,
          latitude: "-2.420000",
          longitude: "-54.700000",
        }),
      ),
    );

    renderApp("/estabelecimentos/bar-da-orla");

    const map = await screen.findByTitle("Mapa da localização de Bar da Orla");
    expect(map.getAttribute("src")).toContain("marker=-2.420000,-54.700000");
    expect(screen.queryByText(/Localização ilustrativa/)).not.toBeInTheDocument();
  });
});
