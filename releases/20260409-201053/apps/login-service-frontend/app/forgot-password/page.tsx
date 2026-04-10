"use client";

import Link from "next/link";
import { useState } from "react";

const COMPANY_CODE_PATTERN = /^[A-Z0-9_-]{2,30}$/;
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export default function ForgotPasswordPage() {
  const [companyCode, setCompanyCode] = useState("");
  const [email, setEmail] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const onSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (isSubmitting) return;

    setError("");
    setSuccess("");

    const normalizedCompanyCode = companyCode.trim().toUpperCase();
    const normalizedEmail = email.trim().toLowerCase();

    if (!normalizedCompanyCode || !normalizedEmail) {
      setError("Company code and email are required.");
      return;
    }

    if (!COMPANY_CODE_PATTERN.test(normalizedCompanyCode)) {
      setError("Please enter a valid company code.");
      return;
    }

    if (!EMAIL_PATTERN.test(normalizedEmail)) {
      setError("Please enter a valid email address.");
      return;
    }

    setIsSubmitting(true);

    try {
      const res = await fetch("/api/auth/forgot-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          companyCode: normalizedCompanyCode,
          email: normalizedEmail,
        }),
      });

      const data = await res.json().catch(() => ({}));

      if (!res.ok || !data?.success) {
        throw new Error(data?.message || `Password reset request failed (${res.status})`);
      }

      setSuccess(
        data?.message ||
          "If the account exists, a password reset link has been sent to the registered email address.",
      );
    } catch (submitError: any) {
      setError(submitError?.message || "Failed to request password reset.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <main className="flex min-h-screen items-center justify-center bg-background p-6">
      <div className="w-full max-w-md rounded border bg-white p-6 shadow-sm">
        <h1 className="text-xl font-bold">Forgot Password</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Enter your company code and registered email address to receive a password reset link.
        </p>

        <form className="mt-4 space-y-3" onSubmit={onSubmit}>
          <div>
            <label className="mb-1 block text-sm font-medium">Company Code</label>
            <input
              className="w-full rounded border px-3 py-2 text-sm uppercase"
              value={companyCode}
              onChange={(event) => setCompanyCode(event.target.value.toUpperCase())}
              autoComplete="organization"
              maxLength={30}
              required
            />
          </div>

          <div>
            <label className="mb-1 block text-sm font-medium">Email</label>
            <input
              className="w-full rounded border px-3 py-2 text-sm"
              type="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              autoComplete="email"
              required
            />
          </div>

          {error && <div className="rounded border border-red-300 bg-red-50 p-2 text-xs text-red-700">{error}</div>}
          {success && (
            <div className="rounded border border-emerald-300 bg-emerald-50 p-2 text-xs text-emerald-700">
              {success}
            </div>
          )}

          <button
            type="submit"
            disabled={isSubmitting}
            className="w-full rounded bg-slate-900 px-3 py-2 text-sm font-semibold text-white disabled:opacity-60"
          >
            {isSubmitting ? "Sending..." : "Send Reset Link"}
          </button>
        </form>

        <div className="mt-4 text-center text-sm">
          <Link className="text-slate-700 underline underline-offset-2 hover:text-slate-900" href="/auth/login">
            Back to sign in
          </Link>
        </div>
      </div>
    </main>
  );
}
