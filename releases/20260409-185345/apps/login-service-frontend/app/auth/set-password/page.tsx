"use client";

import { Suspense, useMemo, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Eye, EyeOff } from "lucide-react";

function SetPasswordFormInner() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const token = useMemo(() => searchParams.get("token")?.trim() || "", [searchParams]);

  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isResending, setIsResending] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const canResendSetupLink =
    Boolean(token) && /setup link/i.test(error) && /(invalid|expired)/i.test(error);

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

    if (!token) {
      setError("Invalid setup link. Please request a new email.");
      return;
    }
    if (!newPassword || !confirmPassword) {
      setError("All fields are required.");
      return;
    }
    if (newPassword !== confirmPassword) {
      setError("New password and confirm password do not match.");
      return;
    }
    if (!isPasswordCompliant) {
      setError("New password does not meet all password requirements.");
      return;
    }

    setIsSubmitting(true);
    try {
      const res = await fetch("/api/auth/set-password-by-token", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token, newPassword }),
      });
      const data = await res.json().catch(() => ({}));

      if (!res.ok || !data?.success) {
        throw new Error(data?.message || `Set password failed (${res.status})`);
      }

      setSuccess("Password set successfully. Redirecting to sign in...");
      setTimeout(() => router.push("/auth/login"), 1200);
    } catch (e: any) {
      setError(e?.message || "Failed to set password.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const onResendSetupLink = async () => {
    if (!token || isResending) {
      return;
    }

    setIsResending(true);
    setSuccess("");
    try {
      const res = await fetch("/api/auth/resend-password-setup-link", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token }),
      });
      const data = await res.json().catch(() => ({}));

      if (!res.ok || !data?.success) {
        throw new Error(data?.message || `Resend setup link failed (${res.status})`);
      }

      setError("");
      setSuccess(
        data?.maskedEmail
          ? `A new password setup link was sent to ${data.maskedEmail}.`
          : "A new password setup link was sent.",
      );
    } catch (e: any) {
      setError(e?.message || "Failed to resend the password setup link.");
    } finally {
      setIsResending(false);
    }
  };

  return (
    <div className="w-full max-w-md rounded border bg-white p-6 shadow-sm">
      <h1 className="text-xl font-bold">Set Password</h1>
      <p className="mt-1 text-sm text-muted-foreground">
        Use this one-time link to set your account password.
      </p>

      <form className="mt-4 space-y-3" onSubmit={onSubmit}>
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

        {error && (
          <div className="rounded border border-red-300 bg-red-50 p-2 text-xs text-red-700">
            <div>{error}</div>
            {canResendSetupLink && (
              <button
                type="button"
                onClick={onResendSetupLink}
                disabled={isResending}
                className="mt-2 inline-flex rounded border border-red-300 bg-white px-2 py-1 font-medium text-red-700 disabled:opacity-60"
              >
                {isResending ? "Sending..." : "Resend setup link"}
              </button>
            )}
          </div>
        )}
        {success && (
          <div className="rounded border border-emerald-300 bg-emerald-50 p-2 text-xs text-emerald-700">{success}</div>
        )}

        <button
          type="submit"
          disabled={isSubmitting}
          className="w-full rounded bg-slate-900 px-3 py-2 text-sm font-semibold text-white disabled:opacity-60"
        >
          {isSubmitting ? "Submitting..." : "Set Password"}
        </button>
      </form>
    </div>
  );
}

export default function SetPasswordPage() {
  return (
    <main className="min-h-screen bg-background flex items-center justify-center p-6">
      <Suspense fallback={<div className="text-sm text-muted-foreground">Loading password setup...</div>}>
        <SetPasswordFormInner />
      </Suspense>
    </main>
  );
}
