"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { redirectToOsFrontend } from "@/lib/os-frontend-redirect";

export default function LoginHistoryPage() {
  const router = useRouter();

  useEffect(() => {
    const token = localStorage.getItem("authToken");
    if (!token) {
      router.replace("/auth/login");
      return;
    }

    const ticket = localStorage.getItem("theone_auth_ticket_v1");
    let email: string | null = null;
    let companyCode: string | null = null;

    try {
      const rawUser = localStorage.getItem("userInfo");
      const user = rawUser ? JSON.parse(rawUser) : null;
      email = typeof user?.email === "string" ? user.email : null;
      companyCode = typeof user?.companyCode === "string" ? user.companyCode : null;
    } catch {
      email = null;
      companyCode = null;
    }

    const redirected = redirectToOsFrontend({
      token,
      ticket,
      email,
      companyCode,
    });

    if (!redirected) {
      router.replace("/auth/login");
    }
  }, [router]);

  return null;
}
