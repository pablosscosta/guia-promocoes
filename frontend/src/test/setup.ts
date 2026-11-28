import "@testing-library/jest-dom/vitest";

import { cleanup } from "@testing-library/react";
import { afterAll, afterEach, beforeAll } from "vitest";

import { tokens } from "../auth/tokens";
import { server } from "./server";

// Any request without a handler fails the test, so no test silently talks to a real API.
beforeAll(() => {
  server.listen({ onUnhandledFrame: "error" });
});

afterEach(() => {
  cleanup();
  server.resetHandlers();
  // The access token lives in module memory: clear it so no session leaks into the next test.
  tokens.clear();
  localStorage.clear();
});

afterAll(() => {
  server.close();
});
