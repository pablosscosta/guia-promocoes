import { createContext, use } from "react";

import type { Me, RegistrationInput } from "../api/types";

export interface AuthContextValue {
  user: Me | null;
  /** True while a stored session is being checked on page load. */
  isChecking: boolean;
  login: (username: string, password: string) => Promise<void>;
  register: (input: RegistrationInput) => Promise<void>;
  logout: () => Promise<void>;
}

export const AuthContext = createContext<AuthContextValue | null>(null);

export function useAuth(): AuthContextValue {
  const value = use(AuthContext);
  if (value === null) {
    throw new Error("useAuth must be used inside <AuthProvider>.");
  }
  return value;
}
