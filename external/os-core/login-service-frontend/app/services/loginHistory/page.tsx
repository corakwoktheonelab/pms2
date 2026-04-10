"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

export default function LoginHistoryPage() {
  const router = useRouter();

  useEffect(() => {
    router.replace("/dashboard");
  }, [router]);

  return null;
}
