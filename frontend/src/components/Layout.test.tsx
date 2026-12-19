import { screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { renderApp } from "../test/render";

describe("Layout", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("opens each new page at the top, not where the previous one was scrolled to", async () => {
    const scrollTo = vi.spyOn(window, "scrollTo").mockImplementation(() => undefined);
    const { user } = renderApp("/");

    await user.click(await screen.findByRole("link", { name: "Ver todas as promoções" }));
    scrollTo.mockClear();
    await screen.findByRole("heading", { level: 1, name: "Promoções" });
    await user.click(screen.getByRole("link", { name: "Estabelecimentos" }));

    expect(
      await screen.findByRole("heading", { level: 1, name: "Estabelecimentos" }),
    ).toBeVisible();
    expect(scrollTo).toHaveBeenCalledWith(0, 0);
  });

  it("shows the brand mark next to the site name, which links home", async () => {
    renderApp("/promocoes");

    const home = await screen.findByRole("link", { name: "Promoções de Teste - Cidade Teste" });

    expect(home).toHaveAttribute("href", "/");
    expect(home.querySelector("svg")).toHaveAttribute("aria-hidden", "true");
  });
});
