"use client";

import { FormEvent, useEffect, useState } from "react";

import { useAuth } from "@/hooks/useAuth";

type TenantProfile = {
  personalId: string | null;
  tenantUserId: string | null;
  fullName: string;
  displayName: string | null;
  contactEmail: string;
  phoneNumber: string | null;
  status: string | null;
  roles: string[];
  departments: string[];
  createdAt: string | null;
  updatedAt: string | null;
};

type TenantPersonalPayload = {
  success: boolean;
  companyCode: string;
  accountType: string | null;
  routingSource: string;
  routedDatabase: string | null;
  tenantSettings: {
    companyCode: string | null;
    defaultLocale: string | null;
    defaultTimezone: string | null;
  } | null;
  profile: TenantProfile;
};

type FormState = {
  fullName: string;
  displayName: string;
  phoneNumber: string;
};

const EMPTY_FORM: FormState = {
  fullName: "",
  displayName: "",
  phoneNumber: "",
};

function toDisplayDate(value: string | null | undefined) {
  if (!value) return "—";
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "—" : date.toLocaleString();
}

function tone(status: string | null | undefined) {
  switch (String(status ?? "").toLowerCase()) {
    case "active":
    case "approved":
      return "bg-emerald-100 text-emerald-800";
    case "invited":
    case "pending":
      return "bg-amber-100 text-amber-800";
    case "inactive":
    case "suspended":
      return "bg-rose-100 text-rose-800";
    default:
      return "bg-slate-100 text-slate-700";
  }
}

function chipItems(values: string[]) {
  return values.length > 0 ? values : ["—"];
}

export default function TenantPersonalPage() {
  const { user, isAuthenticated, isLoading, requireAuth } = useAuth();
  const [payload, setPayload] = useState<TenantPersonalPayload | null>(null);
  const [form, setForm] = useState<FormState>(EMPTY_FORM);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  useEffect(() => {
    requireAuth();
  }, [requireAuth]);

  const hydrateForm = (nextPayload: TenantPersonalPayload) => {
    setPayload(nextPayload);
    setForm({
      fullName: nextPayload.profile.fullName ?? "",
      displayName: nextPayload.profile.displayName ?? "",
      phoneNumber: nextPayload.profile.phoneNumber ?? "",
    });
  };

  const loadProfile = async () => {
    const token = typeof window !== "undefined" ? localStorage.getItem("authToken") : null;
    setLoading(true);
    setError("");

    try {
      const res = await fetch("/api/services/tenant-personal", {
        cache: "no-store",
        headers: token ? { Authorization: `Bearer ${token}` } : undefined,
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data?.success || !data?.profile) {
        throw new Error(data?.message || `Failed to load tenant personal data (${res.status})`);
      }
      hydrateForm(data as TenantPersonalPayload);
    } catch (e: any) {
      setError(e?.message || "Failed to load tenant personal data");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!isLoading && isAuthenticated && user) {
      void loadProfile();
    }
  }, [isLoading, isAuthenticated, user?.id]);

  const submitProfile = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const token = typeof window !== "undefined" ? localStorage.getItem("authToken") : null;

    setSaving(true);
    setError("");
    setSuccess("");

    try {
      const res = await fetch("/api/services/tenant-personal", {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({
          fullName: form.fullName,
          displayName: form.displayName,
          phoneNumber: form.phoneNumber,
        }),
      });

      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data?.success || !data?.profile) {
        throw new Error(data?.message || `Failed to update tenant personal data (${res.status})`);
      }

      hydrateForm(data as TenantPersonalPayload);
      setSuccess("Personal information updated.");
    } catch (e: any) {
      setError(e?.message || "Failed to update tenant personal data");
    } finally {
      setSaving(false);
    }
  };

  if (isLoading || loading) {
    return <main className="min-h-screen bg-background p-6">Loading profile...</main>;
  }

  if (!payload) {
    return (
      <main className="min-h-screen bg-background p-6">
        <div className="mx-auto max-w-4xl rounded border border-red-300 bg-red-50 p-4 text-sm text-red-700">
          {error || "Failed to load tenant personal data."}
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-background p-6">
      <div className="mx-auto max-w-5xl space-y-6">
        <section className="rounded border bg-card p-6 shadow-sm">
          <div className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
            <div className="space-y-2">
              <h1 className="text-2xl font-bold">My Profile</h1>
              <p className="text-sm text-muted-foreground">
                Review and update your tenant personal information. Your sign-in email is managed by
                the central login account, so it is shown here as read-only.
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <span className={`rounded-full px-3 py-1 text-xs font-medium ${tone(payload.profile.status)}`}>
                {payload.profile.status || "unknown"}
              </span>
              <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-medium text-slate-700">
                {payload.companyCode}
              </span>
              <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-medium text-slate-700">
                {payload.accountType || "tenant_user"}
              </span>
            </div>
          </div>
        </section>

        {error ? (
          <div className="rounded border border-red-300 bg-red-50 p-3 text-sm text-red-700">{error}</div>
        ) : null}
        {success ? (
          <div className="rounded border border-emerald-300 bg-emerald-50 p-3 text-sm text-emerald-700">
            {success}
          </div>
        ) : null}

        <div className="grid gap-6 lg:grid-cols-[1.4fr_1fr]">
          <section className="rounded border bg-card p-6 shadow-sm">
            <div className="mb-4">
              <h2 className="text-lg font-semibold">Personal Information</h2>
              <p className="text-sm text-muted-foreground">
                Update the fields stored in your tenant personal record.
              </p>
            </div>

            <form className="space-y-4" onSubmit={submitProfile}>
              <label className="block space-y-1 text-sm">
                <span className="font-medium">Full Name</span>
                <input
                  className="w-full rounded border px-3 py-2"
                  value={form.fullName}
                  onChange={(event) => setForm((prev) => ({ ...prev, fullName: event.target.value }))}
                  required
                />
              </label>

              <label className="block space-y-1 text-sm">
                <span className="font-medium">Display Name</span>
                <input
                  className="w-full rounded border px-3 py-2"
                  value={form.displayName}
                  onChange={(event) => setForm((prev) => ({ ...prev, displayName: event.target.value }))}
                  placeholder="Optional"
                />
              </label>

              <label className="block space-y-1 text-sm">
                <span className="font-medium">Phone Number</span>
                <input
                  className="w-full rounded border px-3 py-2"
                  value={form.phoneNumber}
                  onChange={(event) => setForm((prev) => ({ ...prev, phoneNumber: event.target.value }))}
                  placeholder="+886912345678"
                />
              </label>

              <label className="block space-y-1 text-sm">
                <span className="font-medium">Login Email</span>
                <input
                  className="w-full rounded border bg-slate-50 px-3 py-2 text-slate-600"
                  value={payload.profile.contactEmail}
                  disabled
                  readOnly
                />
                <p className="text-xs text-muted-foreground">
                  Contact email is read-only here because it is tied to your central login account.
                </p>
              </label>

              <div className="flex justify-end">
                <button
                  type="submit"
                  className="rounded bg-slate-900 px-4 py-2 text-sm font-medium text-white disabled:opacity-60"
                  disabled={saving}
                >
                  {saving ? "Saving..." : "Save Changes"}
                </button>
              </div>
            </form>
          </section>

          <section className="space-y-6">
            <div className="rounded border bg-card p-6 shadow-sm">
              <h2 className="text-lg font-semibold">Access Summary</h2>
              <div className="mt-4 space-y-4 text-sm">
                <div>
                  <div className="font-medium text-muted-foreground">Roles</div>
                  <div className="mt-2 flex flex-wrap gap-2">
                    {chipItems(payload.profile.roles).map((value) => (
                      <span key={`role:${value}`} className="rounded-full bg-slate-100 px-3 py-1 text-xs font-medium text-slate-700">
                        {value}
                      </span>
                    ))}
                  </div>
                </div>
                <div>
                  <div className="font-medium text-muted-foreground">Departments</div>
                  <div className="mt-2 flex flex-wrap gap-2">
                    {chipItems(payload.profile.departments).map((value) => (
                      <span key={`department:${value}`} className="rounded-full bg-slate-100 px-3 py-1 text-xs font-medium text-slate-700">
                        {value}
                      </span>
                    ))}
                  </div>
                </div>
                <div className="grid gap-3">
                  <div>
                    <div className="font-medium text-muted-foreground">Personal ID</div>
                    <div className="font-mono text-xs">{payload.profile.personalId || "—"}</div>
                  </div>
                  <div>
                    <div className="font-medium text-muted-foreground">Tenant User ID</div>
                    <div className="font-mono text-xs">{payload.profile.tenantUserId || "—"}</div>
                  </div>
                  <div>
                    <div className="font-medium text-muted-foreground">Created</div>
                    <div>{toDisplayDate(payload.profile.createdAt)}</div>
                  </div>
                  <div>
                    <div className="font-medium text-muted-foreground">Last Updated</div>
                    <div>{toDisplayDate(payload.profile.updatedAt)}</div>
                  </div>
                </div>
              </div>
            </div>

            <div className="rounded border bg-card p-6 shadow-sm">
              <h2 className="text-lg font-semibold">Tenant Defaults</h2>
              <div className="mt-4 grid gap-3 text-sm">
                <div>
                  <div className="font-medium text-muted-foreground">Locale</div>
                  <div>{payload.tenantSettings?.defaultLocale || "—"}</div>
                </div>
                <div>
                  <div className="font-medium text-muted-foreground">Timezone</div>
                  <div>{payload.tenantSettings?.defaultTimezone || "—"}</div>
                </div>
                <div>
                  <div className="font-medium text-muted-foreground">Routing Source</div>
                  <div>{payload.routingSource || "—"}</div>
                </div>
                <div>
                  <div className="font-medium text-muted-foreground">Tenant Database</div>
                  <div>{payload.routedDatabase || "—"}</div>
                </div>
              </div>
            </div>
          </section>
        </div>
      </div>
    </main>
  );
}
