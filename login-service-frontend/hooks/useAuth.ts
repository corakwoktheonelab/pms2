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
      const token = localStorage.getItem("authToken");
      const userInfo = localStorage.getItem("userInfo");

      if (!token || !userInfo) {
        setIsLoading(false);
        return;
      }

      try {
        const res = await fetch("/api/auth/validate", {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        });

        if (!res.ok) throw new Error("Invalid token");

        setUser(JSON.parse(userInfo));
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
    localStorage.removeItem("authToken");
    localStorage.removeItem("userInfo");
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
