import React, { createContext, useContext, useState, useEffect, useCallback } from "react";
import { setAuthTokenGetter } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";

export interface UserPermissions {
  viewDashboard: boolean;
  viewReports: boolean;
  viewProducts: boolean;
  manageProducts: boolean;
  viewInventory: boolean;
  manageInventory: boolean;
  createSales: boolean;
  createReturns: boolean;
  viewInvoices: boolean;
  manageCustomers: boolean;
  manageSuppliers: boolean;
  manageUsers: boolean;
}

export interface AuthUser {
  id: number;
  username: string;
  name: string;
  role: string;
  email: string | null;
  isAdmin: boolean;
  permissions: UserPermissions;
}

interface AuthContextValue {
  user: AuthUser | null;
  token: string | null;
  login: (username: string, password: string) => Promise<void>;
  logout: () => void;
  isLoading: boolean;
  can: (perm: keyof UserPermissions) => boolean;
}

const AuthContext = createContext<AuthContextValue | null>(null);
const TOKEN_KEY = "wms_token";
const USER_KEY = "wms_user";
const BASE = import.meta.env.BASE_URL.replace(/\/$/, "");

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const queryClient = useQueryClient();
  const [user, setUser] = useState<AuthUser | null>(() => {
    try { return JSON.parse(localStorage.getItem(USER_KEY) ?? "null"); } catch { return null; }
  });
  const [token, setToken] = useState<string | null>(() => localStorage.getItem(TOKEN_KEY));
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    setAuthTokenGetter(() => localStorage.getItem(TOKEN_KEY));
  }, []);

  const login = useCallback(async (username: string, password: string) => {
    setIsLoading(true);
    try {
      const res = await fetch(`${BASE}/api/auth/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username, password }),
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({ error: "خطأ في تسجيل الدخول" }));
        throw new Error(err.error ?? "خطأ في تسجيل الدخول");
      }
      const data: { token: string; user: AuthUser } = await res.json();
      localStorage.setItem(TOKEN_KEY, data.token);
      localStorage.setItem(USER_KEY, JSON.stringify(data.user));
      setToken(data.token);
      setUser(data.user);
      setAuthTokenGetter(() => data.token);
    } finally {
      setIsLoading(false);
    }
  }, []);

  const logout = useCallback(() => {
    fetch(`${BASE}/api/auth/logout`, {
      method: "POST",
      headers: { Authorization: `Bearer ${localStorage.getItem(TOKEN_KEY)}` },
    }).catch(() => {});
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(USER_KEY);
    setToken(null);
    setUser(null);
    setAuthTokenGetter(() => null);
    queryClient.clear();
  }, [queryClient]);

  const can = useCallback((perm: keyof UserPermissions): boolean => {
    if (!user) return false;
    if (user.isAdmin) return true;
    return user.permissions[perm] ?? false;
  }, [user]);

  return (
    <AuthContext.Provider value={{ user, token, login, logout, isLoading, can }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be inside AuthProvider");
  return ctx;
}
