"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Eye, EyeOff } from "lucide-react";
import { redirectToOsFrontend } from "@/lib/os-frontend-redirect";

export default function ChangePasswordPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [companyCode, setCompanyCode] = useState("");
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [isSessionLoading, setIsSessionLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [showCurrentPassword, setShowCurrentPassword] = useState(false);
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  useEffect(() => {
    let cancelled = false;

    const loadSessionIdentity = async () => {
      const token = localStorage.getItem("authToken");

      if (!token) {
        if (!cancelled) {
          setError("Session expired. Please login again.");
          setIsSessionLoading(false);
          router.push("/auth/login");
        }
        return;
      }

      try {
        const res = await fetch("/api/auth/validate", {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        });
        const data = await res.json().catch(() => ({}));
        const sessionEmail = String(data?.user?.email ?? "")
          .trim()
          .toLowerCase();
        const sessionCompanyCode = String(data?.user?.companyCode ?? "")
          .trim()
          .toUpperCase();

        if (!res.ok || !data?.success || !sessionEmail || !sessionCompanyCode) {
          throw new Error("Session expired. Please login again.");
        }

        if (cancelled) return;

        setEmail(sessionEmail);
        setCompanyCode(sessionCompanyCode);
      } catch {
        if (!cancelled) {
          setError("Session expired. Please login again.");
          router.push("/auth/login");
        }
      } finally {
        if (!cancelled) {
          setIsSessionLoading(false);
        }
      }
    };

    loadSessionIdentity();

    return () => {
      cancelled = true;
    };
  }, [router]);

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
    if (isSubmitting || isSessionLoading) return;
    setError("");
    setSuccess("");

    if (!email || !companyCode || !currentPassword || !newPassword || !confirmPassword) {
      setError("All fields are required.");
      return;
    }

    const normalizedEmail = email.trim().toLowerCase();
    const normalizedCompanyCode = companyCode.trim().toUpperCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) {
      setError("Please enter a valid email address.");
      return;
    }
    if (!/^[A-Z0-9_-]{2,30}$/.test(normalizedCompanyCode)) {
      setError("Please enter a valid company code.");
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
        body: JSON.stringify({
          email: normalizedEmail,
          companyCode: normalizedCompanyCode,
          currentPassword,
          newPassword,
        }),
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
        const ticket = localStorage.getItem("theone_auth_ticket_v1");
        const redirected = redirectToOsFrontend({
          token,
          ticket,
          email: normalizedEmail,
          companyCode: normalizedCompanyCode,
        });
        if (!redirected) {
          router.push("/auth/login");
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
            <label className="mb-1 block text-sm font-medium">Email</label>
            <input
              className="w-full rounded border bg-slate-50 px-3 py-2 text-sm text-slate-600"
              type="email"
              value={email}
              readOnly
              required
            />
          </div>
          <div>
            <label className="mb-1 block text-sm font-medium">Company Code</label>
            <input
              className="w-full rounded border bg-slate-50 px-3 py-2 text-sm uppercase text-slate-600"
              value={companyCode}
              readOnly
              required
            />
          </div>
          <div>
            <label className="mb-1 block text-sm font-medium">Current Password</label>
            <div className="relative">
              <input
                className="w-full rounded border px-3 py-2 pr-10 text-sm"
                type={showCurrentPassword ? "text" : "password"}
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                required
              />
              <button
                type="button"
                onClick={() => setShowCurrentPassword((value) => !value)}
                className="absolute inset-y-0 right-0 inline-flex items-center px-3 text-slate-500 hover:text-slate-700"
                aria-label={showCurrentPassword ? "Hide current password" : "Show current password"}
                title={showCurrentPassword ? "Hide password" : "Show password"}
              >
                {showCurrentPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
          </div>
          <div>
            <label className="mb-1 block text-sm font-medium">New Password</label>
            <div className="relative">
              <input
                className="w-full rounded border px-3 py-2 pr-10 text-sm"
                type={showNewPassword ? "text" : "password"}
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                required
              />
              <button
                type="button"
                onClick={() => setShowNewPassword((value) => !value)}
                className="absolute inset-y-0 right-0 inline-flex items-center px-3 text-slate-500 hover:text-slate-700"
                aria-label={showNewPassword ? "Hide new password" : "Show new password"}
                title={showNewPassword ? "Hide password" : "Show password"}
              >
                {showNewPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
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
            <div className="relative">
              <input
                className="w-full rounded border px-3 py-2 pr-10 text-sm"
                type={showConfirmPassword ? "text" : "password"}
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                required
              />
              <button
                type="button"
                onClick={() => setShowConfirmPassword((value) => !value)}
                className="absolute inset-y-0 right-0 inline-flex items-center px-3 text-slate-500 hover:text-slate-700"
                aria-label={showConfirmPassword ? "Hide confirm password" : "Show confirm password"}
                title={showConfirmPassword ? "Hide password" : "Show password"}
              >
                {showConfirmPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
          </div>

          {error && <div className="rounded border border-red-300 bg-red-50 p-2 text-xs text-red-700">{error}</div>}
          {success && <div className="rounded border border-emerald-300 bg-emerald-50 p-2 text-xs text-emerald-700">{success}</div>}

          <button
            type="submit"
            disabled={isSubmitting || isSessionLoading}
            className="w-full rounded bg-slate-900 px-3 py-2 text-sm font-semibold text-white disabled:opacity-60"
          >
            {isSessionLoading ? "Loading session..." : isSubmitting ? "Updating..." : "Update Password"}
          </button>
        </form>
      </div>
    </main>
  );
}
