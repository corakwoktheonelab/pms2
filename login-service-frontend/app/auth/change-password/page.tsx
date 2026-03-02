"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { redirectToOsFrontend } from "@/lib/os-frontend-redirect";

export default function ChangePasswordPage() {
  const router = useRouter();
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const passwordChecks = [
    { label: "At least 8 characters", passed: newPassword.length >= 8 },
    { label: "At least one uppercase letter", passed: /[A-Z]/.test(newPassword) },
    { label: "At least one lowercase letter", passed: /[a-z]/.test(newPassword) },
    { label: "At least one number", passed: /\d/.test(newPassword) },
    {
      label: "At least one special character",
      passed: /[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>/?]/.test(newPassword),
    },
    { label: "Maximum 72 characters", passed: newPassword.length <= 72 },
  ];
  const isPasswordCompliant = passwordChecks.every((item) => item.passed);

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return;
    setError("");
    setSuccess("");

    if (!currentPassword || !newPassword || !confirmPassword) {
      setError("All fields are required.");
      return;
    }
    if (newPassword !== confirmPassword) {
      setError("New password and confirm password do not match.");
      return;
    }
    if (newPassword === currentPassword) {
      setError("New password must be different from current password.");
      return;
    }
    if (!isPasswordCompliant) {
      setError("New password does not meet all password requirements.");
      return;
    }

    const token = localStorage.getItem("authToken");
    if (!token) {
      setError("Session expired. Please login again.");
      router.push("/auth/login");
      return;
    }

    setIsSubmitting(true);
    try {
      const res = await fetch("/api/auth/change-password", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ currentPassword, newPassword }),
      });
      const data = await res.json().catch(() => ({}));

      if (!res.ok || !data?.success) {
        const detail = Array.isArray(data?.failedRequirements)
          ? ` (${data.failedRequirements.join("; ")})`
          : "";
        throw new Error((data?.message || `Change password failed (${res.status})`) + detail);
      }

      setSuccess("Password changed successfully. Redirecting...");
      setTimeout(() => {
        let companyCode = "";
        let email = "";
        let role = "";
        try {
          const userInfo = localStorage.getItem("userInfo");
          if (userInfo) {
            const parsed = JSON.parse(userInfo);
            companyCode = parsed?.companyCode || "";
            email = parsed?.email || "";
            role = parsed?.role || "";
          }
        } catch {
          // Ignore parse errors and fallback to dashboard route.
        }

        if (String(role).toLowerCase() === "central_admin") {
          router.push("/dashboard");
          return;
        }

        const redirected = redirectToOsFrontend({ token, email, companyCode });
        if (!redirected) {
          router.push("/dashboard");
        }
      }, 1200);
    } catch (e: any) {
      setError(e?.message || "Failed to change password.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <main className="min-h-screen bg-background flex items-center justify-center p-6">
      <div className="w-full max-w-md rounded border bg-white p-6 shadow-sm">
        <h1 className="text-xl font-bold">Change Password</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          First login detected. You must change your temporary password.
        </p>

        <form className="mt-4 space-y-3" onSubmit={onSubmit}>
          <div>
            <label className="mb-1 block text-sm font-medium">Current Password</label>
            <input
              className="w-full rounded border px-3 py-2 text-sm"
              type="password"
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              required
            />
          </div>
          <div>
            <label className="mb-1 block text-sm font-medium">New Password</label>
            <input
              className="w-full rounded border px-3 py-2 text-sm"
              type="password"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              required
            />
          </div>
          <div className="rounded border bg-slate-50 p-2 text-xs">
            <div className="font-medium text-slate-700">Password requirements</div>
            <ul className="mt-1 space-y-1">
              {passwordChecks.map((item) => (
                <li key={item.label} className={item.passed ? "text-emerald-700" : "text-slate-600"}>
                  {item.passed ? "✓" : "•"} {item.label}
                </li>
              ))}
            </ul>
          </div>
          <div>
            <label className="mb-1 block text-sm font-medium">Confirm New Password</label>
            <input
              className="w-full rounded border px-3 py-2 text-sm"
              type="password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              required
            />
          </div>

          {error && <div className="rounded border border-red-300 bg-red-50 p-2 text-xs text-red-700">{error}</div>}
          {success && <div className="rounded border border-emerald-300 bg-emerald-50 p-2 text-xs text-emerald-700">{success}</div>}

          <button
            type="submit"
            disabled={isSubmitting}
            className="w-full rounded bg-slate-900 px-3 py-2 text-sm font-semibold text-white disabled:opacity-60"
          >
            {isSubmitting ? "Updating..." : "Update Password"}
          </button>
        </form>
      </div>
    </main>
  );
}
