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

const SHELL_AUTH_TIMEOUT_MS = 2000;

type AuthLikePayload = {
  id?: unknown;
  email?: unknown;
  displayName?: unknown;
  role?: unknown;
  systemRole?: unknown;
  accountType?: unknown;
  companyCode?: unknown;
};

function readLocalStorageString(key: string): string | null {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

function writeLocalStorageString(key: string, value: string) {
  try {
    localStorage.setItem(key, value);
  } catch {
    // Ignore localStorage write failures.
  }
}

function removeLocalStorageKey(key: string) {
  try {
    localStorage.removeItem(key);
  } catch {
    // Ignore localStorage removal failures.
  }
}

function parseStoredUser(raw: string | null): AuthLikePayload | null {
  if (!raw) return null;
  try {
    return JSON.parse(raw) as AuthLikePayload;
  } catch {
    return null;
  }
}

function normalizeUser(
  source: AuthLikePayload | null | undefined,
  fallback: Partial<UserInfo> = {},
): UserInfo {
  const email = String(source?.email ?? fallback.email ?? "").trim();
  const displayNameValue = source?.displayName ?? fallback.displayName;
  const displayName =
    typeof displayNameValue === "string" && displayNameValue.trim().length > 0
      ? displayNameValue.trim()
      : email.includes("@")
        ? email.split("@")[0]
        : undefined;

  return {
    id: String(source?.id ?? fallback.id ?? ""),
    email,
    displayName,
    role: String(source?.role ?? source?.systemRole ?? source?.accountType ?? fallback.role ?? "")
      .trim()
      .toLowerCase(),
    companyCode: String(source?.companyCode ?? fallback.companyCode ?? "")
      .trim()
      .toUpperCase(),
  };
}

export function useAuth() {
  const [user, setUser] = useState<UserInfo | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const router = useRouter();

  useEffect(() => {
    let cancelled = false;
    let shellAuthTimeoutId: number | null = null;

    const setAuthenticatedUser = (normalizedUser: UserInfo) => {
      if (cancelled) return;
      setUser(normalizedUser);
      setIsAuthenticated(true);
    };

    const clearStoredAuth = () => {
      removeLocalStorageKey("authToken");
      removeLocalStorageKey("userInfo");
      if (cancelled) return;
      setUser(null);
      setIsAuthenticated(false);
    };

    const finishLoading = () => {
      if (cancelled) return;
      setIsLoading(false);
    };

    const validateToken = async (token: string, fallbackSource?: AuthLikePayload | null) => {
      const res = await fetch("/api/auth/validate", {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      if (!res.ok) {
        throw new Error("Invalid token");
      }

      const data = await res.json().catch(() => ({}));
      const fallbackUser = normalizeUser(fallbackSource ?? null);
      const normalizedUser = normalizeUser(data?.user, fallbackUser);

      writeLocalStorageString("authToken", token);
      writeLocalStorageString("userInfo", JSON.stringify(normalizedUser));
      setAuthenticatedUser(normalizedUser);
    };

    const requestShellAuth = () => {
      if (!(window.parent && window.parent !== window)) {
        finishLoading();
        return;
      }

      window.parent.postMessage(
        {
          type: "theone:shell",
          action: "auth:request",
        },
        "*",
      );

      shellAuthTimeoutId = window.setTimeout(() => {
        finishLoading();
      }, SHELL_AUTH_TIMEOUT_MS);
    };

    const handleShellMessage = (event: MessageEvent) => {
      if (window.parent && window.parent !== window && event.source !== window.parent) {
        return;
      }

      const msg = event.data;
      if (!msg || msg.type !== "theone:service" || msg.action !== "auth") {
        return;
      }

      if (shellAuthTimeoutId) {
        window.clearTimeout(shellAuthTimeoutId);
        shellAuthTimeoutId = null;
      }

      const payload = (msg.payload ?? {}) as AuthLikePayload & { token?: unknown };
      const token = typeof payload.token === "string" ? payload.token.trim() : "";

      if (!token) {
        clearStoredAuth();
        finishLoading();
        return;
      }

      void (async () => {
        try {
          await validateToken(token, payload);
        } catch {
          clearStoredAuth();
        } finally {
          finishLoading();
        }
      })();
    };

    const bootstrapAuth = async () => {
      const token = readLocalStorageString("authToken");
      const storedUser = parseStoredUser(readLocalStorageString("userInfo"));

      if (token) {
        try {
          await validateToken(token, storedUser);
          finishLoading();
          return;
        } catch {
          clearStoredAuth();
        }
      }

      requestShellAuth();
    };

    window.addEventListener("message", handleShellMessage);
    void bootstrapAuth();

    return () => {
      cancelled = true;
      if (shellAuthTimeoutId) {
        window.clearTimeout(shellAuthTimeoutId);
      }
      window.removeEventListener("message", handleShellMessage);
    };
  }, []);

  const clearLocalAuth = () => {
    removeLocalStorageKey("authToken");
    removeLocalStorageKey("userInfo");
    setUser(null);
    setIsAuthenticated(false);
  };

  const logout = async () => {
    const token = readLocalStorageString("authToken");

    try {
      if (token) {
        await fetch("/api/auth/logout", {
          method: "POST",
          headers: {
            Authorization: `Bearer ${token}`,
          },
        });
      }
    } catch {
      // Local logout still proceeds if the revoke call fails.
    } finally {
      clearLocalAuth();
      router.push("/auth/login");
    }
  };

  const requireAuth = () => {
    if (!isLoading && !isAuthenticated) {
      router.push("/auth/login");
    }
  };

  return { user, isLoading, isAuthenticated, logout, requireAuth };
}
