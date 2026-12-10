"use client";

import { createContext, Dispatch, ReactNode, useContext, useEffect, useReducer } from "react";
import type { LoginUser } from "../../lib/facades/siar-facade";

export type AuthState =
  | { status: "idle"; user: null; error: null }
  | { status: "loading"; user: null; error: null }
  | { status: "authenticated"; user: LoginUser; error: null }
  | { status: "error"; user: null; error: string };

type AuthAction =
  | { type: "SESSION_CHECKED" }
  | { type: "LOGIN_STARTED" }
  | { type: "LOGIN_SUCCEEDED"; user: LoginUser }
  | { type: "LOGIN_FAILED"; error: string }
  | { type: "LOGOUT" };

const initialState: AuthState = { status: "loading", user: null, error: null };

function authReducer(state: AuthState, action: AuthAction): AuthState {
  switch (action.type) {
    case "SESSION_CHECKED":
      return state.status === "loading" ? { status: "idle", user: null, error: null } : state;
    case "LOGIN_STARTED":
      return { status: "loading", user: null, error: null };
    case "LOGIN_SUCCEEDED":
      return { status: "authenticated", user: action.user, error: null };
    case "LOGIN_FAILED":
      return { status: "error", user: null, error: action.error };
    case "LOGOUT":
      return { status: "idle", user: null, error: null };
  }
}

const AuthContext = createContext<{ state: AuthState; dispatch: Dispatch<AuthAction> } | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(authReducer, initialState);
  useEffect(() => {
    fetch("/api/auth/session")
      .then(async (response) => {
        if (!response.ok) {
          dispatch({ type: "SESSION_CHECKED" });
          return;
        }
        const data = await response.json();
        if (data.user) dispatch({ type: "LOGIN_SUCCEEDED", user: data.user });
        else dispatch({ type: "SESSION_CHECKED" });
      })
      .catch(() => dispatch({ type: "SESSION_CHECKED" }));
  }, []);
  return <AuthContext.Provider value={{ state, dispatch }}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error("useAuth debe utilizarse dentro de AuthProvider.");
  return context;
}
