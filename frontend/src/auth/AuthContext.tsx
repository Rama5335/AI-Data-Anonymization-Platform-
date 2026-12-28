import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import type { ReactNode } from "react";
import { api, setSession, setSessionExpiredHandler } from "../lib/api";
import type { MessageKey } from "../lib/messages";
import type { AuthUser, LoginResponse } from "../lib/types";

type AuthState =
  | { kind: "loading" }
  | { kind: "anonymous"; notice?: MessageKey }
  | { kind: "authenticated"; user: AuthUser };

type AuthContextValue = {
  state: AuthState;
  login: (username: string, password: string) => Promise<void>;
  register: (username: string, password: string) => Promise<void>;
  logout: () => void;
};

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider(props: { children: ReactNode }) {
  const [state, setState] = useState<AuthState>({ kind: "loading" });

  const begin = useCallback((res: LoginResponse) => {
    setSession(res);
    setState({ kind: "authenticated", user: res.user });
  }, []);

  // After a page load, continue the session kept in the HttpOnly cookie.
  useEffect(() => {
    let cancelled = false;
    api
      .restoreSession()
      .then((res) => {
        if (!cancelled) begin(res);
      })
      .catch(() => {
        if (!cancelled) setState({ kind: "anonymous" });
      });
    return () => {
      cancelled = true;
    };
  }, [begin]);

  // One place handles an expired session for every screen: the signed-in
  // view (user name, role, data) is unmounted and the login page explains why.
  useEffect(() => {
    setSessionExpiredHandler(() => setState({ kind: "anonymous", notice: "session_expired" }));
    return () => setSessionExpiredHandler(() => undefined);
  }, []);

  const login = useCallback(
    async (username: string, password: string) => begin(await api.login({ username, password })),
    [begin],
  );

  const register = useCallback(
    async (username: string, password: string) => {
      await api.register({ username, password });
      begin(await api.login({ username, password }));
    },
    [begin],
  );

  const logout = useCallback(() => {
    setSession(null);
    setState({ kind: "anonymous" });
    // Only the server can delete the cookie. If that fails, say so: a reload
    // would otherwise quietly sign this person in again.
    api.logout().catch(() =>
      setState((s) =>
        s.kind === "anonymous" ? { kind: "anonymous", notice: "sign_out_incomplete" } : s,
      ),
    );
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({ state, login, register, logout }),
    [state, login, register, logout],
  );
  return <AuthContext.Provider value={value}>{props.children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const v = useContext(AuthContext);
  if (!v) throw new Error("useAuth must be used within an AuthProvider");
  return v;
}
