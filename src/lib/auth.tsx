import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { api, tokenStore } from "./api";
import type { User } from "./types";
import i18n from "./i18n";
import { setDefaultCurrency } from "./format";

interface AuthContextValue {
  user: User | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  login: (email: string, password: string) => Promise<void>;
  register: (email: string, full_name: string, password: string) => Promise<void>;
  logout: () => void;
  refresh: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  const applyUser = (me: User | null) => {
    setUser(me);
    if (me) {
      setDefaultCurrency(me.base_currency);
      const wanted = (me.locale || "en").slice(0, 2);
      if (wanted && i18n.resolvedLanguage !== wanted) {
        void i18n.changeLanguage(wanted);
      }
    }
  };

  const refresh = async () => {
    if (!tokenStore.get()) {
      setUser(null);
      setIsLoading(false);
      return;
    }
    try {
      const me = await api<User>("/api/users/me");
      applyUser(me);
    } catch {
      tokenStore.clear();
      setUser(null);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    refresh();
  }, []);

  const login = async (email: string, password: string) => {
    const res = await api<{ access_token: string; refresh_token: string }>(
      "/api/auth/login",
      {
        method: "POST",
        auth: false,
        form: { username: email, password },
      },
    );
    tokenStore.setBoth(res.access_token, res.refresh_token);
    await refresh();
  };

  const register = async (email: string, full_name: string, password: string) => {
    await api("/api/auth/register", {
      method: "POST",
      auth: false,
      body: { email, full_name, password },
    });
    await login(email, password);
  };

  const logout = () => {
    tokenStore.clear();
    setUser(null);
    window.location.href = "/login";
  };

  return (
    <AuthContext.Provider
      value={{ user, isAuthenticated: !!user, isLoading, login, register, logout, refresh }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
}
