"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";

const OS_FRONTEND_PORT = process.env.NEXT_PUBLIC_OS_FRONTEND_PORT || "40000";

function getOsFrontendUrl() {
  if (typeof window === "undefined") return "";
  return `http://${window.location.hostname}:${OS_FRONTEND_PORT}`;
}

export default function DashboardPage() {
  const router = useRouter();
  const [isAuthed, setIsAuthed] = useState(false);
  const [iframeUrl, setIframeUrl] = useState("");

  useEffect(() => {
    fetch("/api/auth/validate", {
      method: "GET",
    })
      .then((res) => {
        if (!res.ok) throw new Error("Invalid token");
        setIframeUrl(getOsFrontendUrl());
        setIsAuthed(true);
      })
      .catch(() => {
        fetch("/api/auth/logout", { method: "POST" }).catch(() => undefined);
        router.replace("/auth/login");
      });
  }, [router]);

  if (!isAuthed) {
    return (
      <div
        style={{
          display: "flex",
          justifyContent: "center",
          alignItems: "center",
          height: "100vh",
          background: "#0a0a0a",
          color: "#fff",
          fontFamily: "Inter, sans-serif",
        }}
      >
        <p>Loading...</p>
      </div>
    );
  }

  return (
    <iframe
      src={iframeUrl}
      style={{
        position: "fixed",
        top: 0,
        left: 0,
        width: "100vw",
        height: "100vh",
        border: "none",
        margin: 0,
        padding: 0,
        overflow: "hidden",
      }}
      allow="clipboard-read; clipboard-write; fullscreen"
      title="OS Desktop"
    />
  );
}
