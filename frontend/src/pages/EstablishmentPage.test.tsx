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

  it("reserves the space of the storefront photo", async () => {
    const { container } = renderApp("/estabelecimentos/bar-da-orla");

    await screen.findByRole("heading", { level: 1, name: "Bar da Orla" });

    expect(container.querySelector("header [data-placeholder]")).toHaveAttribute(
      "data-placeholder",
      "Imagem do estabelecimento",
    );
  });

  it("tells when the establishment does not exist", async () => {
    renderApp("/estabelecimentos/nao-existe");

    expect(await screen.findByText("Estabelecimento não encontrado.")).toBeInTheDocument();
  });
});
