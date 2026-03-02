"use client";

import { useEffect, useState } from "react";
import { useAuth } from "@/hooks/useAuth";

type TenantRecord = {
  id: string;
  companyCode: string | null;
  companyLegalNameEn: string | null;
  companyLocalName: string | null;
  primaryDomainName: string | null;
  contactPersonName: string | null;
  contactEmail: string | null;
  registrationPlan: string | null;
  subscriptionPeriod: string | null;
  numberOfAuthorizedAccounts: number | null;
  databaseHostingType: string | null;
  dbName: string | null;
  status: string;
  provisionedAt: string | null;
  createdAt: string | null;
};

export default function TenantRegistryPage() {
  const { user, isAuthenticated, isLoading, requireAuth } = useAuth();
  const [tenants, setTenants] = useState<TenantRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [statusFilter, setStatusFilter] = useState<"all" | "active" | "provisioning" | "inactive" | "suspended">(
    "all",
  );

  useEffect(() => {
    requireAuth();
  }, [requireAuth]);

  const loadTenants = async () => {
    if (!user) return;
    setLoading(true);
    setError("");
    try {
      const params = new URLSearchParams({ limit: "200" });
      if (statusFilter !== "all") {
        params.set("status", statusFilter);
      }
      if (user.role === "tenant_admin" && user.companyCode) {
        params.set("companyCode", user.companyCode);
      }
      const res = await fetch(`/api/services/tenant-registry/tenants?${params.toString()}`, { cache: "no-store" });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data?.success) {
        throw new Error(data?.message || `Failed to load tenants (${res.status})`);
      }
      const rows: TenantRecord[] = Array.isArray(data.tenants) ? data.tenants : [];
      setTenants(rows);
    } catch (e: any) {
      setError(e?.message || "Failed to load tenants");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!isLoading && isAuthenticated && user) {
      loadTenants();
    }
  }, [isLoading, isAuthenticated, user?.id, user?.role, user?.companyCode, statusFilter]);

  if (isLoading || loading) {
    return <main className="min-h-screen bg-background p-6">Loading tenant registry...</main>;
  }

  return (
    <main className="min-h-screen bg-background p-6">
      <div className="mx-auto max-w-6xl space-y-4">
        <h1 className="text-2xl font-bold">Tenant Registry</h1>
        <p className="text-sm text-muted-foreground">
          Created tenant records from <code>tenant_registry</code>.
        </p>

        <div className="flex items-center gap-2">
          <label className="text-sm">Status Filter</label>
          <select
            className="rounded border px-3 py-2 text-sm"
            value={statusFilter}
            onChange={(event) =>
              setStatusFilter(event.target.value as "all" | "active" | "provisioning" | "inactive" | "suspended")
            }
          >
            <option value="all">All</option>
            <option value="active">Active</option>
            <option value="provisioning">Provisioning</option>
            <option value="inactive">Inactive</option>
            <option value="suspended">Suspended</option>
          </select>
          <button className="rounded border px-3 py-2 text-sm" onClick={loadTenants}>
            Refresh
          </button>
        </div>

        {error && <div className="rounded border border-red-300 bg-red-50 p-3 text-sm text-red-700">{error}</div>}

        <div className="overflow-x-auto rounded border">
          <table className="w-full text-sm">
            <thead className="bg-muted/50">
              <tr>
                <th className="p-2 text-left">Tenant ID</th>
                <th className="p-2 text-left">Company</th>
                <th className="p-2 text-left">Contact</th>
                <th className="p-2 text-left">Plan</th>
                <th className="p-2 text-left">Accounts</th>
                <th className="p-2 text-left">Database</th>
                <th className="p-2 text-left">Status</th>
                <th className="p-2 text-left">Created</th>
              </tr>
            </thead>
            <tbody>
              {tenants.length === 0 && (
                <tr>
                  <td className="p-3 text-muted-foreground" colSpan={8}>
                    No tenant records found.
                  </td>
                </tr>
              )}
              {tenants.map((tenant) => (
                <tr key={tenant.id} className="border-t">
                  <td className="p-2 font-mono text-xs">{tenant.id}</td>
                  <td className="p-2">
                    <div>{tenant.companyLegalNameEn ?? "-"}</div>
                    <div className="text-xs text-muted-foreground">
                      {tenant.companyCode ?? "-"}
                      {tenant.companyLocalName ? ` • ${tenant.companyLocalName}` : ""}
                    </div>
                    <div className="text-xs text-muted-foreground">{tenant.primaryDomainName ?? "-"}</div>
                  </td>
                  <td className="p-2">
                    <div>{tenant.contactPersonName ?? "-"}</div>
                    <div className="text-xs text-muted-foreground">{tenant.contactEmail ?? "-"}</div>
                  </td>
                  <td className="p-2">
                    <div>{tenant.registrationPlan ?? "-"}</div>
                    <div className="text-xs text-muted-foreground">{tenant.subscriptionPeriod ?? "-"}</div>
                  </td>
                  <td className="p-2">{tenant.numberOfAuthorizedAccounts ?? "-"}</td>
                  <td className="p-2">
                    <div>{tenant.databaseHostingType ?? "-"}</div>
                    <div className="text-xs text-muted-foreground">{tenant.dbName ?? "-"}</div>
                  </td>
                  <td className="p-2">{tenant.status ?? "-"}</td>
                  <td className="p-2">
                    {tenant.provisionedAt
                      ? new Date(tenant.provisionedAt).toLocaleString()
                      : tenant.createdAt
                        ? new Date(tenant.createdAt).toLocaleString()
                        : "-"}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </main>
  );
}
