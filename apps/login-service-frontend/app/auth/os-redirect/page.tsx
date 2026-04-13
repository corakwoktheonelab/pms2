"use client";

import { Suspense, useEffect } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { buildOsFrontendRedirectUrl } from "@/lib/os-frontend-redirect";

type StoredUser = {
  email?: string;
  companyCode?: string;
  displayName?: string;
  [key: string]: unknown;
};

function readStoredUser(): StoredUser | null {
  try {
    const raw = localStorage.getItem("userInfo");
    return raw ? (JSON.parse(raw) as StoredUser) : null;
  } catch {
    return null;
  }
}

function mergeUserInfo(user: StoredUser | null, email: string, companyCode: string): StoredUser | null {
  if (!user && !email && !companyCode) return null;

  return {
    ...(user || {}),
    ...(email ? { email } : {}),
    ...(companyCode ? { companyCode } : {}),
    ...(email && !user?.displayName ? { displayName: email.split("@")[0] } : {}),
  };
}

function OsRedirectContent() {
  const router = useRouter();
  const searchParams = useSearchParams();

  useEffect(() => {
    let cancelled = false;

    const completeRedirect = async () => {
      const storedUser = readStoredUser();
      const token =
        String(searchParams.get("token") || localStorage.getItem("authToken") || "").trim();
      const requestedServiceKey = String(searchParams.get("ticketServiceKey") || "").trim();
      const fallbackTicket =
        String(
          searchParams.get("ticket") || localStorage.getItem("theone_auth_ticket_v1") || ""
        ).trim();

      if (!token) {
        router.replace("/auth/login");
        return;
      }

      try {
        const validateRes = await fetch("/api/auth/validate", {
          method: "GET",
          credentials: "include",
          headers: {
            Authorization: `Bearer ${token}`,
          },
        });

        if (!validateRes.ok) {
          throw new Error(`Validation failed (${validateRes.status})`);
        }

        const validateData = await validateRes.json().catch(() => ({}));
        const validatedUser =
          validateData?.user && typeof validateData.user === "object"
            ? (validateData.user as StoredUser)
            : null;

        let ticket = fallbackTicket;
        if (requestedServiceKey) {
          const ticketRes = await fetch("/api/auth/session-ticket", {
            method: "POST",
            credentials: "include",
            headers: {
              "Content-Type": "application/json",
              Authorization: `Bearer ${token}`,
            },
            body: JSON.stringify({ serviceKey: requestedServiceKey }),
          });

          const ticketData = await ticketRes.json().catch(() => null);
          const issuedTicket = String(ticketData?.ticket || ticketData?.data?.ticket || "").trim();
          if (!ticketRes.ok || !issuedTicket) {
            throw new Error(`Ticket issue failed (${ticketRes.status})`);
          }
          ticket = issuedTicket;
        }

        const email = String(
          searchParams.get("email") || validatedUser?.email || storedUser?.email || ""
        ).trim();
        const companyCode = String(
          searchParams.get("companyCode") ||
            validatedUser?.companyCode ||
            storedUser?.companyCode ||
            ""
        ).trim();

        localStorage.setItem("authToken", token);
        if (ticket) {
          localStorage.setItem("theone_auth_ticket_v1", ticket);
        }

        const mergedUser = mergeUserInfo(validatedUser || storedUser, email, companyCode);
        if (mergedUser) {
          localStorage.setItem("userInfo", JSON.stringify(mergedUser));
        }

        const targetUrl = buildOsFrontendRedirectUrl({
          token,
          ticket: ticket || null,
          ticketServiceKey: requestedServiceKey || null,
          email: email || null,
          companyCode: companyCode || null,
          loginFrontendPort: searchParams.get("loginFrontendPort"),
        });

        if (!targetUrl) {
          throw new Error("Missing OS frontend target");
        }

        if (!cancelled) {
          window.location.replace(targetUrl);
        }
      } catch (error) {
        console.error("OS redirect handoff failed:", error);
        localStorage.removeItem("authToken");
        localStorage.removeItem("theone_auth_ticket_v1");
        if (!cancelled) {
          router.replace("/auth/login");
        }
      }
    };

    void completeRedirect();

    return () => {
      cancelled = true;
    };
  }, [router, searchParams]);

  return (
    <div className="rounded border bg-white px-6 py-5 text-sm text-slate-600 shadow-sm">
      Signing you in...
    </div>
  );
}

export default function OsRedirectPage() {
  return (
    <main className="min-h-screen flex items-center justify-center bg-gray-50 px-4">
      <Suspense
        fallback={
          <div className="rounded border bg-white px-6 py-5 text-sm text-slate-600 shadow-sm">
            Signing you in...
          </div>
        }
      >
        <OsRedirectContent />
      </Suspense>
    </main>
  );
}
