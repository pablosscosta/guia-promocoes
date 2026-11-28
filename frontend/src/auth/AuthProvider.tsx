import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useMemo, useState, type ReactNode } from "react";

import { api } from "../api/endpoints";
import { queryKeys } from "../api/queries";
import type { RegistrationInput } from "../api/types";
import { AuthContext, type AuthContextValue } from "./context";
import { tokens } from "./tokens";

export function AuthProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient();
  const [hasSession, setHasSession] = useState(() => tokens.refresh() !== null);
  const me = useQuery({
    queryKey: queryKeys.me,
    queryFn: api.me,
    enabled: hasSession,
    retry: false,
    staleTime: Infinity,
  });

  useEffect(
    () =>
      tokens.onClear(() => {
        setHasSession(false);
        queryClient.removeQueries({ queryKey: queryKeys.me });
        queryClient.removeQueries({ queryKey: queryKeys.merchant });
      }),
    [queryClient],
  );

  const value = useMemo<AuthContextValue>(
    () => ({
      user: hasSession ? (me.data ?? null) : null,
      isChecking: hasSession && me.isPending,
      login: async (username: string, password: string) => {
        tokens.save(await api.login(username, password));
        await queryClient.query({ queryKey: queryKeys.me, queryFn: api.me });
        setHasSession(true);
      },
      register: async (input: RegistrationInput) => {
        const { user, ...pair } = await api.register(input);
        tokens.save(pair);
        queryClient.setQueryData(queryKeys.me, user);
        setHasSession(true);
      },
      logout: async () => {
        const refresh = tokens.refresh();
        tokens.clear();
        if (refresh === null) {
          return;
        }
        try {
          await api.logout(refresh);
        } catch (error) {
          // The local session is already gone; the server-side token just expires on its own.
          console.warn("Logout: could not revoke the refresh token on the server.", error);
        }
      },
    }),
    [hasSession, me.data, me.isPending, queryClient],
  );

  return <AuthContext value={value}>{children}</AuthContext>;
}
