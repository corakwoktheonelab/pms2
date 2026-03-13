"use client";

import { useEffect, useState } from "react";

import { useAuth } from "@/hooks/useAuth";

type PersonalRow = {
  id: string;
  fullName: string;
  displayName: string | null;
  contactEmail: string;
  phoneNumber: string;
  status: string;
  tenantUserId: string | null;
  createdAt: string;
};

type TenantPersonalSnapshot = {
  success: boolean;
  companyCode: string;
  accountType: string | null;
  tenantSequence: number | null;
  routedDatabase: string | null;
  routedHost: string | null;
  routedUser: string | null;
  configuredDatabase: string | null;
  routingSource: string;
  personalCount: number;
  tenantSettings: {
    companyCode: string;
    defaultLocale: string;
    defaultTimezone: string;
  } | null;
  personal: PersonalRow[];
};

const InfoCard = ({ label, value }: { label: string; value: string | number | null | undefined }) => (
  <div className="rounded-lg border bg-white p-4 shadow-sm">
    <div className="text-xs font-medium uppercase tracking-wide text-muted-foreground">{label}</div>
    <div className="mt-1 text-base font-semibold text-foreground">{value ?? "-"}</div>
  </div>
);

export default function TenantPersonalPage() {
  const { user, isAuthenticated, isLoading, requireAuth } = useAuth();
  const [snapshot, setSnapshot] = useState<TenantPersonalSnapshot | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    requireAuth();
  }, [requireAuth]);

  useEffect(() => {
    const loadSnapshot = async () => {
      const token = typeof window !== "undefined" ? localStorage.getItem("authToken") : null;
      setLoading(true);
      setError("");

      try {
        const res = await fetch("/api/services/tenant-personal", {
          cache: "no-store",
          headers: token ? { Authorization: `Bearer ${token}` } : undefined,
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok || !data?.success) {
          throw new Error(data?.message || `Failed to load tenant personal data (${res.status})`);
        }
        setSnapshot(data as TenantPersonalSnapshot);
      } catch (e: any) {
        setError(e?.message || "Failed to load tenant personal data");
      } finally {
        setLoading(false);
      }
    };

    if (!isLoading && isAuthenticated && user) {
      loadSnapshot();
    }
  }, [isLoading, isAuthenticated, user?.id]);

  if (isLoading || loading) {
    return <main className="min-h-screen bg-background p-6">Loading tenant personal data...</main>;
  }

  return (
    <main className="min-h-screen bg-background p-6">
      <div className="mx-auto max-w-6xl space-y-6">
        <div>
          <h1 className="text-2xl font-bold">Tenant Personal</h1>
          <p className="text-sm text-muted-foreground">
            This view is resolved through the tenant routing layer and shows which tenant database the current session is using.
          </p>
        </div>

        {error && <div className="rounded border border-red-300 bg-red-50 p-3 text-sm text-red-700">{error}</div>}

        {snapshot && (
          <>
            <div className="grid gap-4 md:grid-cols-3">
              <InfoCard label="Company Code" value={snapshot.companyCode} />
              <InfoCard label="Tenant Sequence" value={snapshot.tenantSequence} />
              <InfoCard label="Account Type" value={snapshot.accountType} />
              <InfoCard label="Routed Database" value={snapshot.routedDatabase} />
              <InfoCard label="Configured Database" value={snapshot.configuredDatabase} />
              <InfoCard label="DB Host" value={snapshot.routedHost} />
              <InfoCard label="DB User" value={snapshot.routedUser} />
              <InfoCard label="Routing Source" value={snapshot.routingSource} />
              <InfoCard label="Personal Rows" value={snapshot.personalCount} />
            </div>

            <div className="rounded-lg border bg-white p-4 shadow-sm">
              <div className="text-sm font-semibold">Tenant Settings</div>
              <div className="mt-3 grid gap-4 md:grid-cols-3">
                <InfoCard label="Company Code" value={snapshot.tenantSettings?.companyCode} />
                <InfoCard label="Locale" value={snapshot.tenantSettings?.defaultLocale} />
                <InfoCard label="Timezone" value={snapshot.tenantSettings?.defaultTimezone} />
              </div>
            </div>

            <div className="overflow-x-auto rounded border bg-white shadow-sm">
              <table className="w-full text-sm">
                <thead className="bg-muted/50">
                  <tr>
                    <th className="p-2 text-left">ID</th>
                    <th className="p-2 text-left">Full Name</th>
                    <th className="p-2 text-left">Display Name</th>
                    <th className="p-2 text-left">Email</th>
                    <th className="p-2 text-left">Phone</th>
                    <th className="p-2 text-left">Status</th>
                    <th className="p-2 text-left">Tenant User</th>
                    <th className="p-2 text-left">Created</th>
                  </tr>
                </thead>
                <tbody>
                  {snapshot.personal.length === 0 && (
                    <tr>
                      <td className="p-3 text-muted-foreground" colSpan={8}>
                        No personal rows found.
                      </td>
                    </tr>
                  )}
                  {snapshot.personal.map((row) => (
                    <tr key={row.id} className="border-t align-top">
                      <td className="p-2 font-mono text-xs">{row.id}</td>
                      <td className="p-2">{row.fullName}</td>
                      <td className="p-2">{row.displayName ?? "-"}</td>
                      <td className="p-2">{row.contactEmail}</td>
                      <td className="p-2">{row.phoneNumber || "-"}</td>
                      <td className="p-2">{row.status}</td>
                      <td className="p-2 font-mono text-xs">{row.tenantUserId ?? "-"}</td>
                      <td className="p-2">{row.createdAt ? new Date(row.createdAt).toLocaleString() : "-"}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}
      </div>
    </main>
  );
}
