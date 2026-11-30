import { act, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { LoadingState, SLOW_LOADING_MS } from "./States";

describe("LoadingState", () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("explains a slow load only after a while", () => {
    render(<LoadingState slowHint="Acordando o servidor…" />);
    expect(screen.queryByText("Acordando o servidor…")).not.toBeInTheDocument();

    act(() => {
      vi.advanceTimersByTime(SLOW_LOADING_MS);
    });

    expect(screen.getByRole("status")).toHaveTextContent("Acordando o servidor…");
  });

  it("stays a plain loading message without a hint", () => {
    render(<LoadingState />);

    act(() => {
      vi.advanceTimersByTime(SLOW_LOADING_MS * 2);
    });

    expect(screen.getByRole("status")).toHaveTextContent(/^Carregando…$/);
  });
});
