"use client";

import { useEffect, useState } from "react";
import { useAuth } from "@/hooks/useAuth";

type TenantLicense = {
  id: string;
  companyCode: string | null;
  tenantId: string | null;
  licenseType: string | null;
  quotaLimit: number | null;
  quotaUsed: number | null;
  modules: any;
  status: string | null;
  expiresAt: string | null;
  createdAt: string | null;
};

const humanizeModuleKey = (value: string): string =>
  value
    .replace(/([A-Z])/g, " $1")
    .replace(/[_-]+/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .replace(/^./, (char) => char.toUpperCase());

const collectEnabledModules = (input: any): string[] => {
  if (!input) return [];
  if (Array.isArray(input)) {
    return input.map((item) => humanizeModuleKey(String(item ?? ""))).filter((value) => value.length > 0);
  }
  if (typeof input !== "object") {
    return [];
  }

  const enabled = new Set<string>();

  const collectFromObject = (obj: Record<string, any>) => {
    Object.entries(obj).forEach(([key, value]) => {
      if (typeof value === "boolean" && value) {
        enabled.add(humanizeModuleKey(key));
      }
    });
  };

  collectFromObject(input);
  Object.values(input).forEach((value) => {
    if (value && typeof value === "object" && !Array.isArray(value)) {
      collectFromObject(value as Record<string, any>);
    }
  });

  return Array.from(enabled);
};

export default function TenantLicensesPage() {
  const { user, isAuthenticated, isLoading, requireAuth } = useAuth();
  const [licenses, setLicenses] = useState<TenantLicense[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    requireAuth();
  }, [requireAuth]);

  useEffect(() => {
    const loadLicenses = async () => {
      if (!user) return;
      setLoading(true);
      setError("");
      try {
        const res = await fetch("/api/services/tenant-licenses?limit=100", { cache: "no-store" });
        const data = await res.json().catch(() => ({}));
        if (!res.ok || !data?.success) {
          throw new Error(data?.message || `Failed to load licenses (${res.status})`);
        }

        const rows: TenantLicense[] = Array.isArray(data?.licenses) ? data.licenses : [];
        if (user.role === "tenant_admin") {
          setLicenses(rows.filter((l) => (l.companyCode ?? "").toUpperCase() === (user.companyCode ?? "").toUpperCase()));
        } else {
          setLicenses(rows);
        }
      } catch (e: any) {
        setError(e?.message || "Failed to load licenses");
      } finally {
        setLoading(false);
      }
    };

    if (!isLoading && isAuthenticated && user) {
      loadLicenses();
    }
  }, [isLoading, isAuthenticated, user?.id, user?.role, user?.companyCode]);

  if (isLoading || loading) {
    return <main className="min-h-screen bg-background p-6">Loading tenant licenses...</main>;
  }

  return (
    <main className="min-h-screen bg-background p-6">
      <div className="mx-auto max-w-6xl space-y-4">
        <h1 className="text-2xl font-bold">Tenant Licenses</h1>
        {error && <div className="rounded border border-red-300 bg-red-50 p-3 text-sm text-red-700">{error}</div>}

        <div className="overflow-x-auto rounded border">
          <table className="w-full text-sm">
            <thead className="bg-muted/50">
              <tr>
                <th className="p-2 text-left">License ID</th>
                <th className="p-2 text-left">Company</th>
                <th className="p-2 text-left">Type</th>
                <th className="p-2 text-left">Quota</th>
                <th className="p-2 text-left">Modules</th>
                <th className="p-2 text-left">Status</th>
                <th className="p-2 text-left">Expires</th>
              </tr>
            </thead>
            <tbody>
              {licenses.length === 0 && (
                <tr>
                  <td className="p-3 text-muted-foreground" colSpan={7}>
                    No license records.
                  </td>
                </tr>
              )}
              {licenses.map((license) => {
                const selectedModules = collectEnabledModules(license.modules);
                return (
                  <tr key={license.id} className="border-t">
                    <td className="p-2 font-mono text-xs">{license.id}</td>
                    <td className="p-2">
                      <div>{license.companyCode ?? "-"}</div>
                      <div className="text-xs text-muted-foreground">{license.tenantId ?? "-"}</div>
                    </td>
                    <td className="p-2">{license.licenseType ?? "-"}</td>
                    <td className="p-2">
                      {(license.quotaUsed ?? 0).toString()} / {(license.quotaLimit ?? 0).toString()}
                    </td>
                    <td className="p-2">{selectedModules.length > 0 ? selectedModules.join(", ") : "-"}</td>
                    <td className="p-2">{license.status ?? "-"}</td>
                    <td className="p-2">{license.expiresAt ? new Date(license.expiresAt).toLocaleDateString() : "-"}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </main>
  );
}
