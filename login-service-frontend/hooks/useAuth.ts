// login-service-frontend/hooks/useAuth.ts
/* Login authentication hook
  - Manages user authentication state.
  - Validates JWT tokens with the backend.
  - Provides logout and auth-required navigation.
*/
"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";

interface UserInfo {
  id: string;
  email: string;
  displayName?: string;
  role: string;
  companyCode: string;
}

export function useAuth() {
  const [user, setUser] = useState<UserInfo | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const router = useRouter();

  useEffect(() => {
    const bootstrapAuth = async () => {
      try {
        const res = await fetch("/api/auth/validate");

        if (!res.ok) throw new Error("Invalid token");

        const data = await res.json();
        const u = data?.user || {};
        setUser({
          id: u.sub || u.id || "",
          email: u.email || "",
          displayName: u.displayName || u.email || "",
          role: u.displayRoleKey || u.role || u.accountType || "tenant_user",
          companyCode: u.companyCode || "",
        });
        setIsAuthenticated(true);
      } catch {
        logout();
      } finally {
        setIsLoading(false);
      }
    };

    bootstrapAuth();
  }, []);

  const logout = () => {
    fetch("/api/auth/logout", { method: "POST" }).catch(() => undefined);
    setUser(null);
    setIsAuthenticated(false);
    router.push("/auth/login");
  };

  const requireAuth = () => {
    if (!isLoading && !isAuthenticated) {
      router.push("/auth/login");
    }
  };

  return { user, isLoading, isAuthenticated, logout, requireAuth };
}
